package com.thienbao.laboratorymanagement.backend.domain.org_join_request.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_join_request.entity.OrganizationJoinRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizationJoinRequestRepository extends JpaRepository<OrganizationJoinRequest, Long> {

	Optional<OrganizationJoinRequest> findByOrganizationIdAndCreatorIdAndStatus(
			Long organizationId,
			Long creatorId,
			OrganizationJoinRequest.Status status
	);

	boolean existsByOrganizationIdAndCreatorIdAndStatus(
			Long organizationId,
			Long creatorId,
			OrganizationJoinRequest.Status status
	);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	List<OrganizationJoinRequest> findAllByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	List<OrganizationJoinRequest> findAllByOrganizationIdAndStatusOrderByCreatedAtDesc(
			Long organizationId,
			OrganizationJoinRequest.Status status
	);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	List<OrganizationJoinRequest> findAllByCreatorIdOrderByCreatedAtDesc(Long creatorId);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	List<OrganizationJoinRequest> findAllByCreatorIdAndStatusOrderByCreatedAtDesc(
			Long creatorId,
			OrganizationJoinRequest.Status status
	);

	long countByOrganizationIdAndStatus(Long organizationId, OrganizationJoinRequest.Status status);

	@Query("""
			select r.organization.id, count(r)
			from OrganizationJoinRequest r
			where r.organization.id in :orgIds
			  and r.status = :status
			group by r.organization.id
			""")
	List<Object[]> countByOrganizationIdsAndStatus(
			@Param("orgIds") Collection<Long> orgIds,
			@Param("status") OrganizationJoinRequest.Status status
	);

}
