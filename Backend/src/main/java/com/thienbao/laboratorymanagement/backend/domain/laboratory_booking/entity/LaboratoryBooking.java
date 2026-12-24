package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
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
@Table(name = "laboratory_bookings")
public class LaboratoryBooking {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "laboratory_id", nullable = false)
	Laboratory laboratory;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "creator_user_id", nullable = false)
	User creator;

	@Column(name = "start_at", nullable = false)
	Instant startAt;

	@Column(name = "end_at", nullable = false)
	Instant endAt;

	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false)
	Status status;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "actor_user_id", nullable = true)
	User actor;

	@Column(name = "acted_at", nullable = true)
	Instant actedAt;

	@Column(name = "reject_reason", nullable = true)
	String rejectReason;

	@Column(name = "cancel_reason")
	String cancelReason;

	@Column(name = "started_at", nullable = true)
	Instant startedAt;

	@Column(name = "finished_at", nullable = true)
	Instant finishedAt;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public enum Status {
		PENDING,
		APPROVED,
		REJECTED,
		CANCELLED,
		IN_USE,
		COMPLETED,
		EXPIRED
	}

	@PrePersist
	public void prePersist() {
		if (status == null) {
			status = Status.PENDING;
		}
	}

	public static LaboratoryBooking create(
			Laboratory laboratory,
			User creator,
			Instant startAt,
			Instant endAt
	) {
		return LaboratoryBooking.builder()
				.laboratory(laboratory)
				.creator(creator)
				.startAt(startAt)
				.endAt(endAt)
				.status(Status.PENDING)
				.createdAt(Instant.now())
				.build();
	}

}
