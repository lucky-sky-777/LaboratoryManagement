package com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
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
		"laboratory_id",
		"laboratory_name",
		"name",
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
public class EquipmentCategoryResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("laboratory_id")
	Long laboratoryId;

	@JsonProperty("laboratory_name")
	String laboratoryName;

	@JsonProperty("name")
	String name;

	@JsonProperty("created_at")
	Instant createdAt;

}
