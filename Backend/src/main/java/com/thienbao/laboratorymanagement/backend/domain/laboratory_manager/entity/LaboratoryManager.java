package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(
		name = "laboratory_managers",
		uniqueConstraints = @UniqueConstraint(columnNames = {"laboratory_id", "organization_user_id"})
)
public class LaboratoryManager {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "laboratory_id", nullable = false)
	Laboratory laboratory;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_user_id", nullable = false)
	OrganizationUser organizationUser;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "assigned_by_user_id", nullable = true)
	User assignedBy;

	@Column(name = "assigned_at", nullable = false, insertable = false, updatable = false)
	Instant assignedAt;

	public static LaboratoryManager create(Laboratory laboratory, OrganizationUser organizationUser, User assignedBy) {
		return LaboratoryManager.builder()
				.laboratory(laboratory)
				.organizationUser(organizationUser)
				.assignedBy(assignedBy)
				.assignedAt(Instant.now())
				.build();
	}

}
