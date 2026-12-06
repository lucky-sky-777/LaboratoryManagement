package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto;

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
		"organization_user_id",
		"user_id",
		"username",
		"display_name",
		"avatar_url",
		"email",
		"assigned_by_user_id",
		"assigned_by_username",
		"assigned_by_display_name",
		"assigned_at"
})
@JsonInclude(JsonInclude.Include.NON_NULL)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class LaboratoryManagerResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("laboratory_id")
	Long laboratoryId;

	@JsonProperty("organization_user_id")
	Long organizationUserId;

	@JsonProperty("user_id")
	Long userId;

	@JsonProperty("username")
	String username;

	@JsonProperty("display_name")
	String displayName;

	@JsonProperty("avatar_url")
	String avatarUrl;

	@JsonProperty("email")
	String email;

	@JsonProperty("assigned_by_user_id")
	Long assignedByUserId;

	@JsonProperty("assigned_by_username")
	String assignedByUsername;

	@JsonProperty("assigned_by_display_name")
	String assignedByDisplayName;

	@JsonProperty("assigned_at")
	Instant assignedAt;

}
