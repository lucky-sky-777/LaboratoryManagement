package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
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
		"organization_name",
		"laboratory_id",
		"laboratory_name",
		"equipment_id",
		"equipment_name",
		"equipment_qr_code",
		"equipment_tracking_type",
		"quantity",
		"creator_user_id",
		"creator_username",
		"creator_display_name",
		"creator_email",
		"start_at",
		"end_at",
		"status",
		"actor_user_id",
		"actor_username",
		"actor_display_name",
		"acted_at",
		"reject_reason",
		"handed_over_at",
		"returned_at",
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
public class EquipmentBorrowResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("organization_id")
	Long organizationId;

	@JsonProperty("organization_name")
	String organizationName;

	@JsonProperty("laboratory_id")
	Long laboratoryId;

	@JsonProperty("laboratory_name")
	String laboratoryName;

	@JsonProperty("equipment_id")
	Long equipmentId;

	@JsonProperty("equipment_name")
	String equipmentName;

	@JsonProperty("equipment_qr_code")
	String equipmentQrCode;

	@JsonProperty("equipment_tracking_type")
	Equipment.TrackingType equipmentTrackingType;

	@JsonProperty("quantity")
	Integer quantity;

	@JsonProperty("creator_user_id")
	Long creatorUserId;

	@JsonProperty("creator_username")
	String creatorUsername;

	@JsonProperty("creator_display_name")
	String creatorDisplayName;

	@JsonProperty("creator_email")
	String creatorEmail;

	@JsonProperty("start_at")
	Instant startAt;

	@JsonProperty("end_at")
	Instant endAt;

	@JsonProperty("status")
	EquipmentBorrow.Status status;

	@JsonProperty("actor_user_id")
	Long actorUserId;

	@JsonProperty("actor_username")
	String actorUsername;

	@JsonProperty("actor_display_name")
	String actorDisplayName;

	@JsonProperty("acted_at")
	Instant actedAt;

	@JsonProperty("reject_reason")
	String rejectReason;

	@JsonProperty("cancel_reason")
	String cancelReason;

	@JsonProperty("allowed_actions")
	java.util.List<String> allowedActions;

	@JsonProperty("handed_over_at")
	Instant handedOverAt;

	@JsonProperty("returned_at")
	Instant returnedAt;

	@JsonProperty("can_manage")
	Boolean canManage;

	@JsonProperty("created_at")
	Instant createdAt;

}
