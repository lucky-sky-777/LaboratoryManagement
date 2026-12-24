package com.thienbao.laboratorymanagement.backend.domain.equipment_category.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentCategoryRepository extends JpaRepository<EquipmentCategory, Long> {

	@EntityGraph(attributePaths = {"laboratory"})
	List<EquipmentCategory> findAllByLaboratoryIdOrderByNameAsc(Long laboratoryId);

	@EntityGraph(attributePaths = {"laboratory"})
	List<EquipmentCategory> findAllByLaboratoryOrganizationIdOrderByNameAsc(Long organizationId);

	Optional<EquipmentCategory> findByIdAndLaboratoryId(Long id, Long laboratoryId);

	boolean existsByLaboratoryIdAndNameIgnoreCase(Long laboratoryId, String name);

	boolean existsByLaboratoryIdAndNameIgnoreCaseAndIdNot(Long laboratoryId, String name, Long id);

}
