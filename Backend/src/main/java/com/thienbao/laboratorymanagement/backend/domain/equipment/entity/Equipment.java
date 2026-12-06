package com.thienbao.laboratorymanagement.backend.domain.equipment.entity;

import com.thienbao.laboratorymanagement.backend.domain.equipment_category.entity.EquipmentCategory;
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
import java.util.UUID;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "equipments")
public class Equipment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "laboratory_id", nullable = false)
	Laboratory laboratory;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "category_id", nullable = true)
	EquipmentCategory category;

	@Column(name = "name", nullable = false)
	String name;

	@Column(name = "description", nullable = true)
	String description;

	@Enumerated(EnumType.STRING)
	@Column(name = "tracking_type", nullable = false)
	TrackingType trackingType;

	@Column(name = "quantity", nullable = false)
	Integer quantity;

	@Enumerated(EnumType.STRING)
	@Column(name = "status", nullable = false)
	Status status;

	@Column(name = "qr_code", nullable = false, unique = true)
	String qrCode;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	public enum TrackingType {
		INDIVIDUAL,
		QUANTITY
	}

	public enum Status {
		AVAILABLE,
		BORROWED,
		MAINTENANCE,
		BROKEN
	}

	@PrePersist
	public void prePersist() {
		if (trackingType == null) {
			trackingType = TrackingType.INDIVIDUAL;
		}
		if (quantity == null) {
			quantity = 1;
		}
		if (trackingType == TrackingType.INDIVIDUAL) {
			quantity = 1;
		}
		if (status == null) {
			status = Status.AVAILABLE;
		}
		if (qrCode == null || qrCode.isBlank()) {
			qrCode = UUID.randomUUID().toString();
		}
	}

	public static Equipment create(
			Laboratory laboratory,
			EquipmentCategory category,
			String name,
			String description,
			TrackingType trackingType,
			Integer quantity,
			Status status
	) {
		TrackingType resolvedType = trackingType != null ? trackingType : TrackingType.INDIVIDUAL;
		int resolvedQuantity = resolvedType == TrackingType.INDIVIDUAL ? 1 : (quantity != null ? quantity : 1);
		return Equipment.builder()
				.laboratory(laboratory)
				.category(category)
				.name(name)
				.description(description)
				.trackingType(resolvedType)
				.quantity(resolvedQuantity)
				.status(status != null ? status : Status.AVAILABLE)
				.qrCode(UUID.randomUUID().toString())
				.createdAt(Instant.now())
				.build();
	}

}
