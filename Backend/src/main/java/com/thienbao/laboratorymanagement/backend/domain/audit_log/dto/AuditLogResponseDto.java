package com.thienbao.laboratorymanagement.backend.domain.audit_log.dto;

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
import java.util.Map;

@JsonPropertyOrder({
		"id",
		"organization_id",
		"laboratory_id",
		"laboratory_name",
		"actor_user_id",
		"actor_username",
		"actor_display_name",
		"action",
		"entity_type",
		"entity_id",
		"old_value",
		"new_value",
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
public class AuditLogResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("organization_id")
	Long organizationId;

	@JsonProperty("laboratory_id")
	Long laboratoryId;

	@JsonProperty("laboratory_name")
	String laboratoryName;

	@JsonProperty("actor_user_id")
	Long actorUserId;

	@JsonProperty("actor_username")
	String actorUsername;

	@JsonProperty("actor_display_name")
	String actorDisplayName;

	@JsonProperty("action")
	String action;

	@JsonProperty("entity_type")
	String entityType;

	@JsonProperty("entity_id")
	Long entityId;

	@JsonProperty("old_value")
	Map<String, Object> oldValue;

	@JsonProperty("new_value")
	Map<String, Object> newValue;

	@JsonProperty("created_at")
	Instant createdAt;

}
