package com.thienbao.laboratorymanagement.backend.domain.equipment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class UpdateEquipmentRequestDto {

	@JsonProperty("category_id")
	Long categoryId;

	@JsonProperty("clear_category")
	Boolean clearCategory;

	@JsonProperty("name")
	String name;

	@JsonProperty("description")
	String description;

	@JsonProperty("quantity")
	Integer quantity;

	@JsonProperty("maintenance_quantity")
	Integer maintenanceQuantity;

	@JsonProperty("broken_quantity")
	Integer brokenQuantity;

	@JsonProperty("status")
	Equipment.Status status;

}
