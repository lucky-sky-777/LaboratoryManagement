package com.thienbao.laboratorymanagement.backend.domain.org_invite.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface OrganizationInviteRepository extends JpaRepository<OrganizationInvite, Long> {

	boolean existsByOrganizationIdAndReceiverIdAndStatus(
			Long organizationId,
			Long receiverId,
			OrganizationInvite.Status status
	);

	long countByOrganizationIdAndStatus(Long organizationId, OrganizationInvite.Status status);

	long countByReceiverIdAndStatus(Long receiverId, OrganizationInvite.Status status);

	@EntityGraph(attributePaths = {"organization", "sender", "receiver"})
	Page<OrganizationInvite> findAllByOrganizationId(Long organizationId, Pageable pageable);

	@EntityGraph(attributePaths = {"organization", "sender", "receiver"})
	Page<OrganizationInvite> findAllByOrganizationIdAndStatus(
			Long organizationId,
			OrganizationInvite.Status status,
			Pageable pageable
	);

	@EntityGraph(attributePaths = {"organization", "sender", "receiver"})
	Page<OrganizationInvite> findAllByReceiverId(Long receiverId, Pageable pageable);

	@EntityGraph(attributePaths = {"organization", "sender", "receiver"})
	Page<OrganizationInvite> findAllByReceiverIdAndStatus(
			Long receiverId,
			OrganizationInvite.Status status,
			Pageable pageable
	);

}
