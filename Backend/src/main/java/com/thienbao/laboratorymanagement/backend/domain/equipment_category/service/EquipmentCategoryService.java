package com.thienbao.laboratorymanagement.backend.domain.equipment_category.service;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.common.util.PaginationUtils;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto.EquipmentCategoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto.EquipmentCategoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.mapper.EquipmentCategoryMapper;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.repository.EquipmentCategoryRepository;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import com.thienbao.laboratorymanagement.backend.domain.org.service.OrganizationService;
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
import java.util.List;
import java.util.Set;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class EquipmentCategoryService {

	private static final Set<String> ALLOWED_SORTS = Set.of("name", "createdAt", "id");

	EquipmentCategoryRepository equipmentCategoryRepository;
	LaboratoryService laboratoryService;
	LaboratoryManagerService laboratoryManagerService;
	OrganizationService organizationService;
	OrganizationUserService organizationUserService;
	EquipmentCategoryMapper equipmentCategoryMapper;

	@Transactional(readOnly = true)
	public PageResponseDto<EquipmentCategoryResponseDto> getCategoriesByOrganization(
			Long orgId,
			Long labId,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrgMember(orgId, currentUserId);
		if (labId != null) {
			laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		}
		return queryCategories(orgId, labId, keyword, pageable);
	}

	@Transactional(readOnly = true)
	public PageResponseDto<EquipmentCategoryResponseDto> getCategoriesByLaboratory(
			Long orgId,
			Long labId,
			String keyword,
			Long currentUserId,
			Pageable pageable
	) {
		organizationService.throwIfNotExistsById(orgId);
		requireOrgMember(orgId, currentUserId);
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		return queryCategories(orgId, labId, keyword, pageable);
	}

	private PageResponseDto<EquipmentCategoryResponseDto> queryCategories(
			Long orgId,
			Long labId,
			String keyword,
			Pageable pageable
	) {
		Pageable normalized = PaginationUtils.normalize(
				pageable,
				PaginationUtils.DEFAULT_SIZE,
				PaginationUtils.MAX_SIZE,
				Sort.by(Sort.Direction.ASC, "name"),
				ALLOWED_SORTS
		);
		String likePattern = PaginationUtils.toLikePattern(keyword);

		Specification<EquipmentCategory> spec = (root, query, cb) -> {
			List<Predicate> predicates = new ArrayList<>();
			predicates.add(cb.equal(root.get("laboratory").get("organization").get("id"), orgId));
			if (labId != null) {
				predicates.add(cb.equal(root.get("laboratory").get("id"), labId));
			}
			if (likePattern != null) {
				predicates.add(cb.like(cb.lower(root.get("name")), likePattern, '\\'));
			}
			return cb.and(predicates.toArray(new Predicate[0]));
		};

		Page<EquipmentCategory> page = equipmentCategoryRepository.findAll(spec, normalized);
		return PageResponseDto.of(page, equipmentCategoryMapper.toDtoList(page.getContent()));
	}

	@Transactional
	public EquipmentCategoryResponseDto createCategory(
			Long orgId,
			Long labId,
			EquipmentCategoryRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		Laboratory laboratory = laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		String name = validateAndTrimName(request);
		if (equipmentCategoryRepository.existsByLaboratoryIdAndNameIgnoreCase(labId, name)) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"Category '" + name + "' already exists in this laboratory"
			);
		}

		EquipmentCategory saved = equipmentCategoryRepository.save(EquipmentCategory.create(laboratory, name));
		return equipmentCategoryMapper.toDto(saved);
	}

	@Transactional
	public EquipmentCategoryResponseDto updateCategory(
			Long orgId,
			Long labId,
			Long categoryId,
			EquipmentCategoryRequestDto request,
			Long currentUserId
	) {
		organizationService.throwIfNotExistsById(orgId);
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		EquipmentCategory category = findByIdAndLaboratoryIdOrThrow(categoryId, labId);
		String name = validateAndTrimName(request);
		if (equipmentCategoryRepository.existsByLaboratoryIdAndNameIgnoreCaseAndIdNot(labId, name, categoryId)) {
			throw new GlobalException(
					GlobalException.Type.ALREADY_EXISTS,
					"Category '" + name + "' already exists in this laboratory"
			);
		}

		category.setName(name);
		return equipmentCategoryMapper.toDto(equipmentCategoryRepository.save(category));
	}

	@Transactional
	public void deleteCategory(Long orgId, Long labId, Long categoryId, Long currentUserId) {
		organizationService.throwIfNotExistsById(orgId);
		laboratoryService.findByIdAndOrganizationIdOrThrow(labId, orgId);
		laboratoryManagerService.requireLabOrOrgManager(orgId, labId, currentUserId);

		EquipmentCategory category = findByIdAndLaboratoryIdOrThrow(categoryId, labId);
		equipmentCategoryRepository.delete(category);
	}

	@Transactional(readOnly = true)
	public EquipmentCategory findByIdAndLaboratoryIdOrThrow(Long categoryId, Long labId) {
		return equipmentCategoryRepository.findByIdAndLaboratoryId(categoryId, labId)
				.orElseThrow(() -> new GlobalException(
						GlobalException.Type.NOT_FOUND,
						"Equipment category not found with ID: " + categoryId + " in laboratory ID: " + labId
				));
	}

	private void requireOrgMember(Long orgId, Long currentUserId) {
		if (!organizationUserService.isUserInOrganization(orgId, currentUserId)) {
			throw new GlobalException(
					GlobalException.Type.FORBIDDEN,
					"You must be a member of this organization to view equipment categories"
			);
		}
	}

	private String validateAndTrimName(EquipmentCategoryRequestDto request) {
		if (request == null || request.getName() == null || request.getName().isBlank()) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Category name must not be empty");
		}
		return request.getName().trim();
	}

}
