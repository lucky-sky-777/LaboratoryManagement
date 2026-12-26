package com.thienbao.laboratorymanagement.backend.domain.audit_log.repository;

import com.thienbao.laboratorymanagement.backend.domain.audit_log.entity.AuditLog;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {

	@Override
	@EntityGraph(attributePaths = {"laboratory", "actor"})
	@NonNull
	Page<AuditLog> findAll(@Nullable Specification<AuditLog> spec, @NonNull Pageable pageable);

}
