package com.thienbao.laboratorymanagement.backend.domain.org_user.repository;

import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizationUserRepository
		extends JpaRepository<OrganizationUser, Long>, JpaSpecificationExecutor<OrganizationUser> {

	@Override
	@EntityGraph(attributePaths = {"organization", "organization.creator", "user"})
	@NonNull
	Page<OrganizationUser> findAll(@Nullable Specification<OrganizationUser> spec, @NonNull Pageable pageable);

	Optional<OrganizationUser> findByOrganizationIdAndUserId(Long organizationId, Long userId);

	boolean existsByOrganizationIdAndUserId(Long organizationId, Long userId);

	@EntityGraph(attributePaths = {"organization", "user"})
	List<OrganizationUser> findAllByOrganizationId(Long organizationId);

	@EntityGraph(attributePaths = {"organization", "organization.creator", "user"})
	List<OrganizationUser> findAllByUserId(Long userId);

	@EntityGraph(attributePaths = {"user"})
	List<OrganizationUser> findAllByOrganizationIdAndRoleIn(Long organizationId, Collection<OrganizationUser.Role> roles);

	@Query("""
			select ou.organization.id
			from OrganizationUser ou
			where ou.user.id = :userId
			  and ou.role in :roles
			""")
	List<Long> findManagedOrganizationIdsByUserId(
			@Param("userId") Long userId,
			@Param("roles") Collection<OrganizationUser.Role> roles
	);

	long countByUserId(Long userId);

	long countByUserIdAndRole(Long userId, OrganizationUser.Role role);

	long countByUserIdAndRoleIn(Long userId, Collection<OrganizationUser.Role> roles);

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
