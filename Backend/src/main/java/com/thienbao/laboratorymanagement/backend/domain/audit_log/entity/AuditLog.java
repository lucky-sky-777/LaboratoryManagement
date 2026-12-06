package com.thienbao.laboratorymanagement.backend.domain.audit_log.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "audit_logs")
public class AuditLog {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id", nullable = false)
	Organization organization;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "laboratory_id", nullable = true)
	Laboratory laboratory;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "actor_user_id", nullable = true)
	User actor;

	@Column(name = "action", nullable = false)
	String action;

	@Column(name = "entity_type", nullable = false)
	String entityType;

	@Column(name = "entity_id", nullable = false)
	Long entityId;

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "old_value", columnDefinition = "jsonb")
	Map<String, Object> oldValue;

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "new_value", columnDefinition = "jsonb")
	Map<String, Object> newValue;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public static AuditLog create(
			Organization organization,
			Laboratory laboratory,
			User actor,
			String action,
			String entityType,
			Long entityId,
			Map<String, Object> oldValue,
			Map<String, Object> newValue
	) {
		return AuditLog.builder()
				.organization(organization)
				.laboratory(laboratory)
				.actor(actor)
				.action(action)
				.entityType(entityType)
				.entityId(entityId)
				.oldValue(oldValue)
				.newValue(newValue)
				.createdAt(Instant.now())
				.build();
	}

}
