package com.thienbao.laboratorymanagement.backend.domain.org.repository;

import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import org.jspecify.annotations.NonNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OrganizationRepository extends JpaRepository<Organization, Long> {

	@Override
	@EntityGraph(attributePaths = {"creator"})
	@NonNull
	Page<Organization> findAll(@NonNull Pageable pageable);

	@EntityGraph(attributePaths = {"creator"})
	Optional<Organization> findByCode(String code);

	boolean existsByCode(String code);

	@EntityGraph(attributePaths = {"creator"})
	Page<Organization> findAllByCreatorId(Long creatorId, Pageable pageable);

	@EntityGraph(attributePaths = {"creator"})
	Page<Organization> findAllByPrivacy(Organization.Privacy privacy, Pageable pageable);

}
