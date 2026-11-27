package com.thienbao.laboratorymanagement.backend.domain.laboratory.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.CreateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.LaboratoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.UpdateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.mapper.LaboratoryMapper;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.repository.LaboratoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class LaboratoryService {

	LaboratoryRepository laboratoryRepository;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	UserService userService;
	LaboratoryMapper laboratoryMapper;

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
				request.getStatus()
		);

		Laboratory saved = laboratoryRepository.save(laboratory);
		return laboratoryMapper.toDto(saved);
	}

	@Transactional(readOnly = true)
	public List<LaboratoryResponseDto> getOrganizationLaboratories(
			Long orgId,
			Laboratory.Status status,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrganizationMember(orgId, currentUserId);

		List<Laboratory> laboratories = status != null
				? laboratoryRepository.findAllByOrganizationIdAndStatusOrderByCreatedAtDesc(orgId, status)
				: laboratoryRepository.findAllByOrganizationIdOrderByCreatedAtDesc(orgId);

		return laboratoryMapper.toDtoList(laboratories);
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
		return laboratoryMapper.toDto(laboratory);
	}

	@Transactional
	public LaboratoryResponseDto updateLaboratory(
			Long orgId,
			Long labId,
			UpdateLaboratoryRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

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
		}

		Laboratory saved = laboratoryRepository.save(laboratory);
		return laboratoryMapper.toDto(saved);
	}

	@Transactional
	public LaboratoryResponseDto updateLaboratoryStatus(
			Long orgId,
			Long labId,
			Laboratory.Status status,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

		if (status == null) {
			throw new GlobalException(
					GlobalException.Type.INVALID_REQUEST,
					"Laboratory status must be provided"
			);
		}

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratory.updateStatus(status);
		Laboratory saved = laboratoryRepository.save(laboratory);
		return laboratoryMapper.toDto(saved);
	}

	@Transactional
	public void deleteLaboratory(
			Long orgId,
			Long labId,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		organizationUserService.requireManager(orgId, currentUserId);

		Laboratory laboratory = findByIdAndOrganizationIdOrThrow(labId, orgId);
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

	private String normalizeOptionalText(String value) {
		if (value == null) {
			return null;
		}
		String trimmed = value.trim();
		return trimmed.isEmpty() ? null : trimmed;
	}

}
