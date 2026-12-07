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

	@Builder.Default
	@Column(name = "maintenance_quantity", nullable = false)
	Integer maintenanceQuantity = 0;

	@Builder.Default
	@Column(name = "broken_quantity", nullable = false)
	Integer brokenQuantity = 0;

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
		if (maintenanceQuantity == null || maintenanceQuantity < 0) {
			maintenanceQuantity = 0;
		}
		if (brokenQuantity == null || brokenQuantity < 0) {
			brokenQuantity = 0;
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

	public int getSafeMaintenanceQuantity() {
		return maintenanceQuantity != null ? Math.max(0, maintenanceQuantity) : 0;
	}

	public int getSafeBrokenQuantity() {
		return brokenQuantity != null ? Math.max(0, brokenQuantity) : 0;
	}

	public int getUsableQuantity() {
		int total = quantity != null ? Math.max(0, quantity) : 0;
		return Math.max(0, total - getSafeMaintenanceQuantity() - getSafeBrokenQuantity());
	}

	public void syncStatusFromQuantities(long heldQty) {
		int maint = getSafeMaintenanceQuantity();
		int broken = getSafeBrokenQuantity();
		int usable = getUsableQuantity();
		long available = Math.max(0L, usable - heldQty);

		if (available > 0) {
			this.status = Status.AVAILABLE;
		} else if (heldQty > 0) {
			this.status = Status.BORROWED;
		} else if (maint > 0) {
			this.status = Status.MAINTENANCE;
		} else if (broken > 0) {
			this.status = Status.BROKEN;
		} else {
			this.status = Status.AVAILABLE;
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
		Status resolvedStatus = status != null ? status : Status.AVAILABLE;
		return Equipment.builder()
				.laboratory(laboratory)
				.category(category)
				.name(name)
				.description(description)
				.trackingType(resolvedType)
				.quantity(resolvedQuantity)
				.maintenanceQuantity(resolvedStatus == Status.MAINTENANCE ? resolvedQuantity : 0)
				.brokenQuantity(resolvedStatus == Status.BROKEN ? resolvedQuantity : 0)
				.status(resolvedStatus)
				.qrCode(UUID.randomUUID().toString())
				.createdAt(Instant.now())
				.build();
	}

}
