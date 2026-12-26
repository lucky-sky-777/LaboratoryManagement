package com.thienbao.laboratorymanagement.backend.domain.org_join_request.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_join_request.entity.OrganizationJoinRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
	Page<OrganizationJoinRequest> findAllByOrganizationId(Long organizationId, Pageable pageable);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	Page<OrganizationJoinRequest> findAllByOrganizationIdAndStatus(
			Long organizationId,
			OrganizationJoinRequest.Status status,
			Pageable pageable
	);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	Page<OrganizationJoinRequest> findAllByOrganizationIdIn(Collection<Long> organizationIds, Pageable pageable);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	Page<OrganizationJoinRequest> findAllByOrganizationIdInAndStatus(
			Collection<Long> organizationIds,
			OrganizationJoinRequest.Status status,
			Pageable pageable
	);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	Page<OrganizationJoinRequest> findAllByCreatorId(Long creatorId, Pageable pageable);

	@EntityGraph(attributePaths = {"organization", "creator", "actor"})
	Page<OrganizationJoinRequest> findAllByCreatorIdAndStatus(
			Long creatorId,
			OrganizationJoinRequest.Status status,
			Pageable pageable
	);

	long countByOrganizationIdAndStatus(Long organizationId, OrganizationJoinRequest.Status status);

	long countByOrganizationIdInAndStatus(
			Collection<Long> organizationIds,
			OrganizationJoinRequest.Status status
	);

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
