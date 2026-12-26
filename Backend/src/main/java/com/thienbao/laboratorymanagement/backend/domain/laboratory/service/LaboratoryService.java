package com.thienbao.laboratorymanagement.backend.domain.laboratory.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.CreateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.LaboratoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.UpdateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.mapper.LaboratoryMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.repository.LaboratoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.LaboratoryManagerResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.mapper.LaboratoryManagerMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository.LaboratoryManagerRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import jakarta.persistence.criteria.Predicate;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class LaboratoryService {

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "name", "id");

	WorkflowGuard workflow;

	LaboratoryRepository laboratoryRepository;
	LaboratoryManagerRepository laboratoryManagerRepository;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	UserService userService;
	LaboratoryMapper laboratoryMapper;
	LaboratoryManagerMapper laboratoryManagerMapper;

	@Transactional
	public LaboratoryResponseDto createLaboratory(
			Long orgId,
			CreateLaboratoryRequestDto request,
			Long currentUserId
	) {
		Organization organization = organizationService.findByIdOrThrow(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

		if (request == null || request.getName() == null || request.getName().isBlank()) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Laboratory name must not be empty"
			);
		}

		String trimmedName = request.getName().trim();
		if (laboratoryRepository.existsByOrganizationIdAndNameIgnoreCase(orgId, trimmedName)) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"A laboratory with name '" + trimmedName + "' already exists in this organization"
			);
		}

		User creator = userService.findByIdOrThrow(currentUserId);
		Laboratory laboratory = Laboratory.create(
				organization,
				creator,
				trimmedName,
				normalizeOptionalText(request.getDescription()),
				normalizeOptionalText(request.getLocation()),
				Laboratory.Status.ACTIVE
		);

		Laboratory saved = laboratoryRepository.save(laboratory);
		return enrichDto(saved, currentUserId, true);
	}

	@Transactional(readOnly = true)
	public PageResponseDto<LaboratoryResponseDto> getOrganizationLaboratories(
			Long orgId,
			Laboratory.Status status,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrganizationMember(orgId, currentUserId);

		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"),
				ALLOWED_SORTS
		);
		String likePattern = PaginationUtils.toLikePattern(keyword);

		Specification<Laboratory> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("organization").get("id"), orgId));
			if (status != null) {
				predicates.add(cb.equal(root.get("status"), status));
			}
			if (likePattern != null) {
				predicates.add(cb.or(
						cb.like(cb.lower(root.get("name")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(root.get("location"), "")), likePattern, '\\'),
						cb.like(cb.lower(cb.coalesce(root.get("description"), "")), likePattern, '\\')
				));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<Laboratory> page = laboratoryRepository.findAll(spec, normalized);
		return PageResponseDto.of(page, enrichDtoList(page.getContent(), orgId, currentUserId));
	}

	@Transactional(readOnly = true)
	public LaboratoryResponseDto getLaboratoryById(
			Long orgId,
			Long labId,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrganizationMember(orgId, currentUserId);

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);
		boolean canManage = isLabOrOrgManager(orgId, labId, currentUserId);
		return enrichDto(laboratory, currentUserId, canManage);
	}

	@Transactional
	public LaboratoryResponseDto updateLaboratory(
			Long orgId,
			Long labId,
			UpdateLaboratoryRequestDto request,
			Long currentUserId
	) {
		workflow.lab(orgId, labId);
		organizationService.throwIfNotExistsById(orgId);
		requireLabOrOrgManager(orgId, labId, currentUserId);

		if (request == null) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Update laboratory request must not be empty"
			);
		}

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);

		if (request.getName() != null) {
			if (request.getName().isBlank()) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Laboratory name must not be empty"
				);
			}
			String trimmedName = request.getName().trim();
			if (laboratoryRepository.existsByOrganizationIdAndNameIgnoreCaseAndIdNot(orgId, trimmedName, labId)) {
				throw new GlobalException(
						GlobalException.Type.ALREADY_EXISTS,
						"A laboratory with name '" + trimmedName + "' already exists in this organization"
				);
			}
			laboratory.setName(trimmedName);
		}

		if (request.getDescription() != null) {
			laboratory.setDescription(normalizeOptionalText(request.getDescription()));
		}

		if (request.getLocation() != null) {
			laboratory.setLocation(normalizeOptionalText(request.getLocation()));
		}

		if (request.getStatus() != null) {
			laboratory.updateStatus(request.getStatus());
			workflow.inactive(laboratory, currentUserId);
		}

		Laboratory saved = laboratoryRepository.save(laboratory);
		return enrichDto(saved, currentUserId, true);
	}

	@Transactional
	public LaboratoryResponseDto updateLaboratoryStatus(
			Long orgId,
			Long labId,
			Laboratory.Status status,
			Long currentUserId
	) {
		workflow.lab(orgId, labId);
		organizationService.throwIfNotExistsById(orgId);
		requireLabOrOrgManager(orgId, labId, currentUserId);

		if (status == null) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Laboratory status must be provided"
			);
		}

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratory.updateStatus(status);
		workflow.inactive(laboratory, currentUserId);
		Laboratory saved = laboratoryRepository.save(laboratory);
		return enrichDto(saved, currentUserId, true);
	}

	@Transactional
	public void deleteLaboratory(
			Long orgId,
			Long labId,
			Long currentUserId
	) {
		workflow.lab(orgId, labId);
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);
		workflow.beforeDelete(orgId, labId, null);
		laboratoryRepository.delete(laboratory);
	}

	@Transactional(readOnly = true)
	public Laboratory findByIdAndOrganizationIdOrThrow(Long labId, Long orgId) {
		return laboratoryRepository
				.findByIdAndOrganizationId(labId, orgId)
				.orElseThrow(() ->
						new GlobalException(
								GlobalException.Type.NOT_FOUND,
								"Laboratory not found with ID: " + labId + " in organization ID: " + orgId
						)
				);
	}

	private void requireOrganizationMember(Long orgId, Long currentUserId) {
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to view its laboratories"
			);
		}
	}

	private boolean isLabOrOrgManager(Long orgId, Long labId, Long userId) {
		OrganizationUser membership = organizationUserService.findMember(orgId, userId).orElse(null);
		if (membership == null) {
			return false;
		}
		if (OrganizationUser.Role.OWNER.equals(membership.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(membership.getRole())) {
			return true;
		}
		return OrganizationUser.Role.LABORATORY_MANAGER.equals(membership.getRole())
				&& laboratoryManagerRepository.existsByLaboratoryIdAndOrganizationUserUserId(labId, userId);
	}

	private void requireLabOrOrgManager(Long orgId, Long labId, Long userId) {
		if (!isLabOrOrgManager(orgId, labId, userId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You do not have permission to manage this laboratory"
			);
		}
	}

	private LaboratoryResponseDto enrichDto(Laboratory laboratory, Long currentUserId, boolean canManage) {
		LaboratoryResponseDto dto = laboratoryMapper.toDto(laboratory);
		List<LaboratoryManager> managers = laboratory.getId() != null
				? laboratoryManagerRepository.findAllByLaboratoryIdOrderByAssignedAtDesc(laboratory.getId())
				: Collections.emptyList();
		dto.setManagers(laboratoryManagerMapper.toDtoList(managers));
		dto.setCanManage(canManage);
		return dto;
	}

	private List<LaboratoryResponseDto> enrichDtoList(List<Laboratory> laboratories, Long orgId, Long currentUserId) {
		if (laboratories.isEmpty()) {
			return Collections.emptyList();
		}
		OrganizationUser caller = organizationUserService.findMember(orgId, currentUserId).orElse(null);
		boolean isOrgManager = caller != null
				&& (OrganizationUser.Role.OWNER.equals(caller.getRole())
				|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(caller.getRole()));
		boolean isLabManager = caller != null && OrganizationUser.Role.LABORATORY_MANAGER.equals(caller.getRole());

		List<Long> labIds = laboratories.stream().map(Laboratory::getId).toList();
		Map<Long, List<LaboratoryManagerResponseDto>> managersByLab = laboratoryManagerRepository
				.findAllByLaboratoryIdInOrderByAssignedAtDesc(labIds)
				.stream()
				.map(laboratoryManagerMapper::toDto)
				.collect(Collectors.groupingBy(LaboratoryManagerResponseDto::getLaboratoryId));

		Set<Long> assignedLabIds = isLabManager
				? managersByLab.entrySet().stream()
						.filter(e -> e.getValue().stream().anyMatch(m -> currentUserId.equals(m.getUserId())))
						.map(Map.Entry::getKey)
						.collect(Collectors.toSet())
				: Collections.emptySet();

		return laboratories.stream().map(lab -> {
			LaboratoryResponseDto dto = laboratoryMapper.toDto(lab);
			List<LaboratoryManagerResponseDto> labManagers = managersByLab.getOrDefault(lab.getId(), Collections.emptyList());
			dto.setManagers(labManagers);
			dto.setCanManage(isOrgManager || (isLabManager && assignedLabIds.contains(lab.getId())));
			return dto;
		}).toList();
	}

	private String normalizeOptionalText(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

}
