package com.thienbao.laboratorymanagement.backend.domain.equipment.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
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
public interface EquipmentRepository extends JpaRepository<Equipment, Long>, JpaSpecificationExecutor<Equipment> {

	@Override
	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	@NonNull
	Page<Equipment> findAll(@Nullable Specification<Equipment> spec, @NonNull Pageable pageable);

	long countByLaboratoryOrganizationId(Long organizationId);

	Optional<Equipment> findByIdAndLaboratoryId(Long id, Long laboratoryId);

	Optional<Equipment> findByIdAndLaboratoryOrganizationId(Long id, Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	Optional<Equipment> findByQrCodeAndLaboratoryOrganizationId(String qrCode, Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	Optional<Equipment> findByQrCode(String qrCode);

}
