package com.thienbao.laboratorymanagement.backend.domain.org.service;

import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.workflow.WorkflowGuard;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.org.dto.request.CreateOrganizationRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org.dto.request.UpdateOrganizationRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org.dto.response.OrganizationResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.mapper.OrganizationMapper;
import com.thienbao.laboratorymanagement.backend.domain.org.repository.OrganizationRepository;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.repository.OrganizationUserRepository;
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
public class OrganizationService {

	private static final Set<String> ALLOWED_SORTS = Set.of("createdAt", "name", "id");

	WorkflowGuard workflow;

	OrganizationRepository organizationRepository;
	OrganizationUserRepository organizationUserRepository;
	UserService userService;
	OrganizationMapper organizationMapper;

	@Transactional
	public OrganizationResponseDto createOrganization(CreateOrganizationRequestDto request, Long currentUserId) {
		if (request == null || request.getName() == null || request.getName().isBlank()) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Organization name must not be empty");
		}
		User creator = userService.findByIdOrThrow(currentUserId);

		Organization organization = organizationMapper.toOrganization(request);
		organization.setName(request.getName().trim());
		if (request.getDescription() != null) {
			String desc = request.getDescription().trim();
			organization.setDescription(desc.isEmpty() ? null : desc);
		}
		organization.setCreator(creator);

		Organization saved = organizationRepository.save(organization);

		// Automatically add creator as OWNER in organization_users
		OrganizationUser ownerMembership = OrganizationUser.create(
				saved,
				creator,
				OrganizationUser.Role.OWNER
		);
		organizationUserRepository.save(ownerMembership);

		return organizationMapper.toOrganizationResponseDto(saved);
	}

	@Transactional(readOnly = true)
	public OrganizationResponseDto getById(Long id, Long currentUserId) {
		Organization organization = findByIdOrThrow(id);
		if (Organization.Privacy.PRIVATE.equals(organization.getPrivacy())
				&& !organizationUserRepository.existsByOrganizationIdAndUserId(id, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You do not have access to this private organization"
			);
		}
		return organizationMapper.toOrganizationResponseDto(organization);
	}

	@Transactional(readOnly = true)
	public OrganizationResponseDto getByCode(String code) {
		Organization organization = findByCodeOrThrow(code);
		return organizationMapper.toOrganizationResponseDto(organization);
	}

	@Transactional(readOnly = true)
	public Page<OrganizationResponseDto> getAll(Pageable pageable) {
		Pageable normalized = PaginationUtils.normalize(
				pageable, PaginationUtils.DEFAULT_SIZE, PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"), ALLOWED_SORTS
		);
		return organizationRepository.findAllByPrivacy(Organization.Privacy.PUBLIC, normalized)
				.map(organizationMapper::toOrganizationResponseDto);
	}

	@Transactional(readOnly = true)
	public Page<OrganizationResponseDto> getByCreatorId(Long creatorId, Pageable pageable) {
		Pageable normalized = PaginationUtils.normalize(
				pageable, PaginationUtils.DEFAULT_SIZE, PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"), ALLOWED_SORTS
		);
		return organizationRepository.findAllByCreatorId(creatorId, normalized)
				.map(organizationMapper::toOrganizationResponseDto);
	}

	@Transactional(readOnly = true)
	public Page<OrganizationResponseDto> getPublicOrganizations(Pageable pageable) {
		Pageable normalized = PaginationUtils.normalize(
				pageable, PaginationUtils.DEFAULT_SIZE, PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.DESC, "createdAt"), ALLOWED_SORTS
		);
		return organizationRepository.findAllByPrivacy(Organization.Privacy.PUBLIC, normalized)
				.map(organizationMapper::toOrganizationResponseDto);
	}

	@Transactional
	public OrganizationResponseDto updateOrganization(Long id, UpdateOrganizationRequestDto request, Long currentUserId) {
		Organization organization = findByIdOrThrow(id);

		OrganizationUser membership = organizationUserRepository
				.findByOrganizationIdAndUserId(id, currentUserId)
				.orElse(null);

		boolean canUpdate = membership != null && (
				OrganizationUser.Role.OWNER.equals(membership.getRole())
						|| OrganizationUser.Role.ORGANIZATION_MANAGER.equals(membership.getRole())
		);
		if (!canUpdate) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Only the owner or organization manager can update this organization");
		}

		if (request == null) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Update organization request must not be empty");
		}
		if (request.getName() != null) {
			if (request.getName().isBlank()) {
				throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Organization name must not be empty");
			}
			request.setName(request.getName().trim());
		}
		if (request.getDescription() != null) {
			String desc = request.getDescription().trim();
			organization.setDescription(desc.isEmpty() ? null : desc);
			request.setDescription(null);
		}

		organizationMapper.updateOrganizationFromDto(request, organization);
		Organization saved = organizationRepository.save(organization);
		return organizationMapper.toOrganizationResponseDto(saved);
	}

	@Transactional
	public void deleteById(Long id, Long currentUserId) {
		workflow.organization(id);
		Organization organization = findByIdOrThrow(id);

		OrganizationUser membership = organizationUserRepository
				.findByOrganizationIdAndUserId(id, currentUserId)
				.orElse(null);
		boolean isOwner = (membership != null && OrganizationUser.Role.OWNER.equals(membership.getRole()))
				|| (organization.getCreator() != null && organization.getCreator().getId().equals(currentUserId));
		if (!isOwner) {
			throw new GlobalException(GlobalException.Type.FORBIDDEN, "Only the owner can delete this organization");
		}

		workflow.beforeDelete(id, null, null);
		organizationRepository.delete(organization);
	}

	@Transactional(readOnly = true)
	public Organization findByIdOrThrow(Long id) {
		return organizationRepository
				.findById(id)
				.orElseThrow(() ->
						new GlobalException(GlobalException.Type.NOT_FOUND, "Organization not found with ID: " + id)
				);
	}

	@Transactional(readOnly = true)
	public Organization findByCodeOrThrow(String code) {
		return organizationRepository
				.findByCode(code)
				.orElseThrow(() ->
						new GlobalException(GlobalException.Type.NOT_FOUND, "Organization not found with code: " + code)
				);
	}

	@Transactional
	public Organization save(Organization organization) {
		return organizationRepository.save(organization);
	}

	@Transactional(readOnly = true)
	public boolean existsById(Long id) {
		return organizationRepository.existsById(id);
	}

	@Transactional(readOnly = true)
	public boolean existsByCode(String code) {
		return organizationRepository.existsByCode(code);
	}

	@Transactional(readOnly = true)
	public void throwIfNotExistsById(Long id) {
		if (!organizationRepository.existsById(id)) {
			throw new GlobalException(GlobalException.Type.NOT_FOUND, "Organization not found with ID: " + id);
		}
	}

	@Transactional(readOnly = true)
	public void throwIfExistsByCode(String code) {
		if (organizationRepository.existsByCode(code)) {
			throw new GlobalException(GlobalException.Type.ALREADY_EXISTS, "Organization code already exists: " + code);
		}
	}

}
