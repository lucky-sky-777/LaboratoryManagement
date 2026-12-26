package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity.LaboratoryManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
public interface LaboratoryManagerRepository extends JpaRepository<LaboratoryManager, Long> {

	@EntityGraph(attributePaths = {"laboratory", "organizationUser", "organizationUser.user", "assignedBy"})
	List<LaboratoryManager> findAllByLaboratoryIdOrderByAssignedAtDesc(Long laboratoryId);

	@EntityGraph(attributePaths = {"laboratory", "organizationUser", "organizationUser.user", "assignedBy"})
	Page<LaboratoryManager> findAllByLaboratoryId(Long laboratoryId, Pageable pageable);

	@EntityGraph(attributePaths = {"laboratory", "organizationUser", "organizationUser.user", "assignedBy"})
	List<LaboratoryManager> findAllByLaboratoryIdInOrderByAssignedAtDesc(List<Long> laboratoryIds);

	@EntityGraph(attributePaths = {"laboratory", "organizationUser", "organizationUser.user"})
	List<LaboratoryManager> findAllByOrganizationUserUserIdAndLaboratoryOrganizationId(Long userId, Long organizationId);

	@Query("""
			select lm.laboratory.id
			from LaboratoryManager lm
			where lm.organizationUser.user.id = :userId
			  and lm.laboratory.organization.id = :organizationId
			""")
	Set<Long> findManagedLaboratoryIdsByUserIdAndOrgId(
			@Param("userId") Long userId,
			@Param("organizationId") Long organizationId
	);

	@Query("""
			select lm.laboratory.id
			from LaboratoryManager lm
			where lm.organizationUser.user.id = :userId
			""")
	Set<Long> findAllManagedLaboratoryIdsByUserId(@Param("userId") Long userId);

	Optional<LaboratoryManager> findByLaboratoryIdAndOrganizationUserId(Long laboratoryId, Long organizationUserId);

	Optional<LaboratoryManager> findByLaboratoryIdAndOrganizationUserUserId(Long laboratoryId, Long userId);

	boolean existsByLaboratoryIdAndOrganizationUserId(Long laboratoryId, Long organizationUserId);

	boolean existsByLaboratoryIdAndOrganizationUserUserId(Long laboratoryId, Long userId);

	void deleteAllByOrganizationUserId(Long organizationUserId);

}
