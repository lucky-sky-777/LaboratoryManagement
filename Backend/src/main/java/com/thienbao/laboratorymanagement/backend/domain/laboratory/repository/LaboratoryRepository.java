package com.thienbao.laboratorymanagement.backend.domain.laboratory.repository;

import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LaboratoryRepository extends JpaRepository<Laboratory, Long> {

	List<Laboratory> findAllByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	List<Laboratory> findAllByOrganizationIdAndStatusOrderByCreatedAtDesc(
			Long organizationId,
			Laboratory.Status status
	);

	Optional<Laboratory> findByIdAndOrganizationId(Long id, Long organizationId);

	boolean existsByOrganizationIdAndNameIgnoreCase(Long organizationId, String name);

	boolean existsByOrganizationIdAndNameIgnoreCaseAndIdNot(Long organizationId, String name, Long id);

}
