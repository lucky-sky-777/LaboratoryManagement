package com.thienbao.laboratorymanagement.backend.domain.laboratory.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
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
@Table(name = "laboratories")
public class Laboratory {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id", nullable = false)
	Organization organization;

	@Column(name = "name", nullable = false)
	String name;

	@Column(name = "description", nullable = true)
	String description;

	@Column(name = "location", nullable = true)
	String location;

	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false)
	Status status;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "creator_user_id", nullable = false)
	User creator;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public enum Status {
		ACTIVE,
		INACTIVE
	}

	@PrePersist
	public void prePersist() {
		if (status == null) {
			status = Status.ACTIVE;
		}
	}

	public void updateStatus(Status status) {
		this.status = status;
	}

	public static Laboratory create(
			Organization organization,
			User creator,
			String name,
			String description,
			String location,
			Status status
	) {
		return Laboratory.builder()
				.organization(organization)
				.creator(creator)
				.name(name)
				.description(description)
				.location(location)
				.status(status != null ? status : Status.ACTIVE)
				.createdAt(Instant.now())
				.build();
	}

}
