package com.thienbao.laboratorymanagement.backend.domain.org_invite.entity;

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
@Table(name = "organization_invites")
public class OrganizationInvite {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id", nullable = false)
	Organization organization;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "sender_user_id", nullable = false)
	User sender;

	@Column(name = "sent_at", nullable = false, insertable = false, updatable = false)
	Instant sentAt;

	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false)
	Status status;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "receiver_user_id", nullable = false)
	User receiver;

	@Column(name = "responded_at", nullable = true)
	Instant respondedAt;

	public enum Status {
		PENDING,
		APPROVED,
		REJECTED,
		CANCELLED
	}

	@PrePersist
	public void prePersist() {
		if (status == null) {
			status = Status.PENDING;
		}
		if (sentAt == null) {
			sentAt = Instant.now();
		}
	}

	public boolean isPending() {
		return Status.PENDING.equals(this.status);
	}

	public void approve() {
		this.status = Status.APPROVED;
		this.respondedAt = Instant.now();
	}

	public void reject() {
		this.status = Status.REJECTED;
		this.respondedAt = Instant.now();
	}

	public void cancel() {
		this.status = Status.CANCELLED;
		this.respondedAt = Instant.now();
	}

	public static OrganizationInvite create(Organization organization, User sender, User receiver) {
		return OrganizationInvite.builder()
				.organization(organization)
				.sender(sender)
				.receiver(receiver)
				.sentAt(Instant.now())
				.status(Status.PENDING)
				.build();
	}

}
