package com.thienbao.laboratorymanagement.backend.domain.equipment_category.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EquipmentCategoryRepository
		extends JpaRepository<EquipmentCategory, Long>, JpaSpecificationExecutor<EquipmentCategory> {

	@Override
	@EntityGraph(attributePaths = {"laboratory"})
	@NonNull
	Page<EquipmentCategory> findAll(@Nullable Specification<EquipmentCategory> spec, @NonNull Pageable pageable);

	Optional<EquipmentCategory> findByIdAndLaboratoryId(Long id, Long laboratoryId);

	boolean existsByLaboratoryIdAndNameIgnoreCase(Long laboratoryId, String name);

	boolean existsByLaboratoryIdAndNameIgnoreCaseAndIdNot(Long laboratoryId, String name, Long id);

}
