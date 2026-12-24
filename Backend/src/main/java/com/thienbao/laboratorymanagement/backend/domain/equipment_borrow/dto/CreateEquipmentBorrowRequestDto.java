package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto;

import com.thienbao.laboratorymanagement.backend.domain.workflow.CountDeserializer;
import tools.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class CreateEquipmentBorrowRequestDto {

	@JsonProperty("quantity")
	@JsonDeserialize(using = CountDeserializer.class)
	Integer quantity;

	@JsonProperty("start_at")
	Instant startAt;

	@JsonProperty("end_at")
	Instant endAt;

}
