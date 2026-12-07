package com.thienbao.laboratorymanagement.backend.domain.equipment.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@JsonPropertyOrder({
		"id",
		"organization_id",
		"laboratory_id",
		"laboratory_name",
		"laboratory_status",
		"category_id",
		"category_name",
		"name",
		"description",
		"tracking_type",
		"quantity",
		"available_quantity",
		"borrowed_quantity",
		"maintenance_quantity",
		"broken_quantity",
		"status",
		"qr_code",
		"can_manage",
		"created_at"
})
@JsonInclude(JsonInclude.Include.NON_NULL)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class EquipmentResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("organization_id")
	Long organizationId;

	@JsonProperty("laboratory_id")
	Long laboratoryId;

	@JsonProperty("laboratory_name")
	String laboratoryName;

	@JsonProperty("laboratory_status")
	Laboratory.Status laboratoryStatus;

	@JsonProperty("category_id")
	Long categoryId;

	@JsonProperty("category_name")
	String categoryName;

	@JsonProperty("name")
	String name;

	@JsonProperty("description")
	String description;

	@JsonProperty("tracking_type")
	Equipment.TrackingType trackingType;

	@JsonProperty("quantity")
	Integer quantity;

	@JsonProperty("available_quantity")
	Integer availableQuantity;

	@JsonProperty("borrowed_quantity")
	Integer borrowedQuantity;

	@JsonProperty("maintenance_quantity")
	Integer maintenanceQuantity;

	@JsonProperty("broken_quantity")
	Integer brokenQuantity;

	@JsonProperty("status")
	Equipment.Status status;

	@JsonProperty("qr_code")
	String qrCode;

	@JsonProperty("can_manage")
	Boolean canManage;

	@JsonProperty("created_at")
	Instant createdAt;

}
