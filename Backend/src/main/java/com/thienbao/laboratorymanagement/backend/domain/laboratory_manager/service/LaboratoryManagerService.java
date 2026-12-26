package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.AssignLaboratoryManagerRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.LaboratoryManagerResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.mapper.LaboratoryManagerMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class LaboratoryManagerService {

	private static final Set<String> ALLOWED_SORTS = Set.of("assignedAt", "id");

	LaboratoryManagerRepository laboratoryManagerRepository;
	LaboratoryService laboratoryService;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	OrganizationUserRepository organizationUserRepository;
	UserService userService;
	LaboratoryManagerMapper laboratoryManagerMapper;

	@Transactional(readOnly = true)
	public PageResponseDto<LaboratoryManagerResponseDto> getLabManagers(
			Long orgId,
			Long labId,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "You must be a member of this organization to view laboratory managers");
		}
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "assignedAt"),
				ALLOWED_SORTS
		);
		Page<LaboratoryManager> managers = laboratoryManagerRepository.findAllByLaboratoryId(labId, normalized);
		return PageResponseDto.of(managers, laboratoryManagerMapper.toDtoList(managers.getContent()));
	}

	@Transactional
	public LaboratoryManagerResponseDto assignLabManager(
			Long orgId,
			Long labId,
			AssignLaboratoryManagerRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);

		if (request == null || (request.getOrganizationUserId() == null && request.getUserId() == null)) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "organization_user_id or user_id must be provided");
		}

		OrganizationUser targetMember;
		if (request.getOrganizationUserId() != null) {
			targetMember = organizationUserRepository.findById(request.getOrganizationUserId())
					.orElseThrow(() -> new GlobalException(GlobalException.Type.NOT_FOUND, "Organization member not found"));
			if (!targetMember.getOrganization().getId().equals(orgId)) {
				throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Member does not belong to this organization");
			}
		} else {
			targetMember = organizationUserService.getMemberOrThrow(orgId, request.getUserId());
		}

		if (!OrganizationUser.Role.LABORATORY_MANAGER.equals(targetMember.getRole())) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Only members with role LABORATORY_MANAGER can be assigned to manage a laboratory"
			);
		}

		if (laboratoryManagerRepository.existsByLaboratoryIdAndOrganizationUserId(labId, targetMember.getId())) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"This user is already assigned as a manager of this laboratory"
			);
		}

		User assignedBy = userService.findByIdOrThrow(currentUserId);
		LaboratoryManager assignment = LaboratoryManager.create(laboratory, targetMember, assignedBy);
		LaboratoryManager saved = laboratoryManagerRepository.save(assignment);
		return laboratoryManagerMapper.toDto(saved);
	}

	@Transactional
	public void removeLabManager(Long orgId, Long labId, Long targetUserId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);

		LaboratoryManager assignment = laboratoryManagerRepository
				.findByLaboratoryIdAndOrganizationUserUserId(labId, targetUserId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Laboratory manager assignment not found for user ID: " + targetUserId
				));

		laboratoryManagerRepository.delete(assignment);
	}

	@Transactional(readOnly = true)
	public boolean isLabOrOrgManager(Long orgId, Long labId, Long userId) {
		return organizationUserRepository.findByOrganizationIdAndUserId(orgId, userId)
				.map(member -> {
					if (OrganizationUser.Role.OWNER.equals(member.getRole())
							|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(member.getRole())) {
						return true;
					}
					return OrganizationUser.Role.LABORATORY_MANAGER.equals(member.getRole())
							&& laboratoryManagerRepository.existsByLaboratoryIdAndOrganizationUserUserId(labId, userId);
				})
				.orElse(false);
	}

	@Transactional(readOnly = true)
	public void requireLabOrOrgManager(Long orgId, Long labId, Long userId) {
		if (!isLabOrOrgManager(orgId, labId, userId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You do not have permission to manage this laboratory"
			);
		}
	}

}
