package com.thienbao.laboratorymanagement.backend.domain.org_user.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizationUserRepository extends JpaRepository<OrganizationUser, Long> {

	Optional<OrganizationUser> findByOrganizationIdAndUserId(Long organizationId, Long userId);

	boolean existsByOrganizationIdAndUserId(Long organizationId, Long userId);

	@EntityGraph(attributePaths = {"organization", "user"})
	List<OrganizationUser> findAllByOrganizationId(Long organizationId);

	@EntityGraph(attributePaths = {"organization", "organization.creator", "user"})
	List<OrganizationUser> findAllByUserId(Long userId);

	@EntityGraph(attributePaths = {"user"})
	List<OrganizationUser> findAllByOrganizationIdAndRoleIn(Long organizationId, Collection<OrganizationUser.Role> roles);

	long countByOrganizationId(Long organizationId);

	long countByOrganizationIdAndRole(Long organizationId, OrganizationUser.Role role);

	long countByOrganizationIdAndRoleIn(Long organizationId, Collection<OrganizationUser.Role> roles);

	@Query("""
			select ou.organization.id, count(ou)
			from OrganizationUser ou
			where ou.organization.id in :orgIds
			group by ou.organization.id
			""")
	List<Object[]> countMembersByOrganizationIds(@Param("orgIds") Collection<Long> orgIds);

	Optional<OrganizationUser> findByOrganizationIdAndRole(Long organizationId, OrganizationUser.Role role);

	void deleteByOrganizationIdAndUserId(Long organizationId, Long userId);

}
