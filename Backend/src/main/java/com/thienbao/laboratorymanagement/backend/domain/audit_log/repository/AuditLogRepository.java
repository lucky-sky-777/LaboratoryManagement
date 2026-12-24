package com.thienbao.laboratorymanagement.backend.domain.audit_log.repository;

import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

	@EntityGraph(attributePaths = {"laboratory", "actor"})
	List<AuditLog> findTop100ByOrganizationIdOrderByCreatedAtDesc(Long organizationId);

	@EntityGraph(attributePaths = {"laboratory", "actor"})
	List<AuditLog> findTop100ByOrganizationIdAndLaboratoryIdOrderByCreatedAtDesc(Long organizationId, Long laboratoryId);

	@EntityGraph(attributePaths = {"laboratory", "actor"})
	List<AuditLog> findTop100ByOrganizationIdAndLaboratoryIdInOrderByCreatedAtDesc(Long organizationId, List<Long> laboratoryIds);

	@EntityGraph(attributePaths = {"laboratory", "actor"})
	List<AuditLog> findTop50ByOrganizationIdAndEntityTypeAndEntityIdOrderByCreatedAtDesc(
			Long organizationId,
			String entityType,
			Long entityId
	);

}
