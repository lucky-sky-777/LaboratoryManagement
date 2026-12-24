package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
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
@Table(name = "equipment_borrows")
public class EquipmentBorrow {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "equipment_id", nullable = false)
	Equipment equipment;

	@Column(name = "quantity", nullable = false)
	Integer quantity;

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

	@Column(name = "handed_over_at", nullable = true)
	Instant handedOverAt;

	@Column(name = "returned_at", nullable = true)
	Instant returnedAt;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public enum Status {
		PENDING,
		APPROVED,
		REJECTED,
		CANCELLED,
		HANDED_OVER,
		RETURNED,
		OVERDUE,
		EXPIRED
	}

	@PrePersist
	public void prePersist() {
		if (quantity == null) {
			quantity = 1;
		}
		if (status == null) {
			status = Status.PENDING;
		}
	}

	public static EquipmentBorrow create(
			Equipment equipment,
			User creator,
			Integer quantity,
			Instant startAt,
			Instant endAt
	) {
		return EquipmentBorrow.builder()
				.equipment(equipment)
				.creator(creator)
				.quantity(quantity != null ? quantity : 1)
				.startAt(startAt)
				.endAt(endAt)
				.status(Status.PENDING)
				.createdAt(Instant.now())
				.build();
	}

}
