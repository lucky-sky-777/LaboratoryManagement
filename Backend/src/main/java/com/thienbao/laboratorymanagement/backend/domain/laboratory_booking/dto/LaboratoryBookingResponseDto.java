package com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_booking.entity.LaboratoryBooking;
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
		"laboratory_location",
		"laboratory_status",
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
		"started_at",
		"finished_at",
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
public class LaboratoryBookingResponseDto {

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

	@JsonProperty("laboratory_location")
	String laboratoryLocation;

	@JsonProperty("laboratory_status")
	Laboratory.Status laboratoryStatus;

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
	LaboratoryBooking.Status status;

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

	@JsonProperty("started_at")
	Instant startedAt;

	@JsonProperty("finished_at")
	Instant finishedAt;

	@JsonProperty("can_manage")
	Boolean canManage;

	@JsonProperty("created_at")
	Instant createdAt;

}
