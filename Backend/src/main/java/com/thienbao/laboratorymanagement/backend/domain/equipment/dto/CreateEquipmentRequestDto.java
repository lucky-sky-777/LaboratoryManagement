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
public class CreateEquipmentRequestDto {

	@JsonProperty("category_id")
	Long categoryId;

	@JsonProperty("name")
	String name;

	@JsonProperty("description")
	String description;

	@JsonProperty("tracking_type")
	Equipment.TrackingType trackingType;

	@JsonProperty("quantity")
	Integer quantity;

	@JsonProperty("status")
	Equipment.Status status;

}
