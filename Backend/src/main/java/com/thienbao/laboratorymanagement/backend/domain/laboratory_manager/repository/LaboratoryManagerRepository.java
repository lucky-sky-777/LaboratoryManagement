package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LaboratoryManagerRepository extends JpaRepository<LaboratoryManager, Long> {

	List<LaboratoryManager> findAllByLaboratoryIdOrderByAssignedAtDesc(Long laboratoryId);

	List<LaboratoryManager> findAllByLaboratoryIdInOrderByAssignedAtDesc(List<Long> laboratoryIds);

	List<LaboratoryManager> findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(Long userId, Long organizationId);

	Optional<LaboratoryManager> findByLaboratoryIdAndOrganizationUserId(Long laboratoryId, Long organizationUserId);

	Optional<LaboratoryManager> findByLaboratoryIdAndOrganizationUserUserId(Long laboratoryId, Long userId);

	boolean existsByLaboratoryIdAndOrganizationUserId(Long laboratoryId, Long organizationUserId);

	boolean existsByLaboratoryIdAndOrganizationUserUserId(Long laboratoryId, Long userId);

	void deleteAllByOrganizationUserId(Long organizationUserId);

}
