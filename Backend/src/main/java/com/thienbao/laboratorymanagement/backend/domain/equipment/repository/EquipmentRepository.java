package com.thienbao.laboratorymanagement.backend.domain.equipment.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	List<Equipment> findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	List<Equipment> findAllByLaboratoryIdOrderByCreatedAtDesc(Long laboratoryId);

	long countByLaboratoryOrganizationId(Long organizationId);

	Optional<Equipment> findByIdAndLaboratoryId(Long id, Long laboratoryId);

	Optional<Equipment> findByIdAndLaboratoryOrganizationId(Long id, Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	Optional<Equipment> findByQrCodeAndLaboratoryOrganizationId(String qrCode, Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "laboratory.organization", "category"})
	Optional<Equipment> findByQrCode(String qrCode);

}
