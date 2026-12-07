package com.thienbao.laboratorymanagement.backend.domain.equipment.repository;

import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

	List<Equipment> findAllByLaboratoryOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	List<Equipment> findAllByLaboratoryIdOrderByCreatedAtDesc(Long laboratoryId);

	Optional<Equipment> findByIdAndLaboratoryId(Long id, Long laboratoryId);

	Optional<Equipment> findByIdAndLaboratoryOrganizationId(Long id, Long organizationId);

	Optional<Equipment> findByQrCodeAndLaboratoryOrganizationId(String qrCode, Long organizationId);

	Optional<Equipment> findByQrCode(String qrCode);

}
