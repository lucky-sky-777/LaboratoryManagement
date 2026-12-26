package com.thienbao.laboratorymanagement.backend.domain.laboratory.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LaboratoryRepository extends JpaRepository<Laboratory, Long>, JpaSpecificationExecutor<Laboratory> {

	@Override
	@EntityGraph(attributePaths = {"organization", "creator"})
	@NonNull
	Page<Laboratory> findAll(@Nullable Specification<Laboratory> spec, @NonNull Pageable pageable);

	long countByOrganizationId(Long organizationId);

	Optional<Laboratory> findByIdAndOrganizationId(Long id, Long organizationId);

	boolean existsByOrganizationIdAndNameIgnoreCase(Long organizationId, String name);

	boolean existsByOrganizationIdAndNameIgnoreCaseAndIdNot(Long organizationId, String name, Long id);

}
