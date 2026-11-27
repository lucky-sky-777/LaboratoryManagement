package com.thienbao.laboratorymanagement.backend.domain.org_invite.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrganizationInviteRepository extends JpaRepository<OrganizationInvite, Long> {

	boolean existsByOrganizationIdAndReceiverIdAndStatus(
			Long organizationId,
			Long receiverId,
			OrganizationInvite.Status status
	);

	List<OrganizationInvite> findAllByOrganizationIdOrderBySentAtDesc(Long organizationId);

	List<OrganizationInvite> findAllByOrganizationIdAndStatusOrderBySentAtDesc(
			Long organizationId,
			OrganizationInvite.Status status
	);

	List<OrganizationInvite> findAllByReceiverIdOrderBySentAtDesc(Long receiverId);

	List<OrganizationInvite> findAllByReceiverIdAndStatusOrderBySentAtDesc(
			Long receiverId,
			OrganizationInvite.Status status
	);

}
