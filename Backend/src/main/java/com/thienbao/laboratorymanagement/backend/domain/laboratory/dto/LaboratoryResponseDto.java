package com.thienbao.laboratorymanagement.backend.domain.laboratory.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.LaboratoryManagerResponseDto;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;
import java.util.List;

@JsonPropertyOrder(value = {
		"id",
		"organization_id",
		"organization_name",
		"organization_code",
		"name",
		"description",
		"location",
		"status",
		"creator_user_id",
		"creator_username",
		"creator_display_name",
		"creator_avatar_url",
		"creator_email",
		"managers",
		"can_manage",
		"created_at"
})
@JsonInclude(value = JsonInclude.Include.NON_NULL)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class LaboratoryResponseDto {

	@JsonProperty(value = "id")
	Long id;

	@JsonProperty(value = "organization_id")
	Long organizationId;

	@JsonProperty(value = "organization_name")
	String organizationName;

	@JsonProperty(value = "organization_code")
	String organizationCode;

	@JsonProperty(value = "name")
	String name;

	@JsonProperty(value = "description")
	String description;

	@JsonProperty(value = "location")
	String location;

	@JsonProperty(value = "status")
	Laboratory.Status status;

	@JsonProperty(value = "creator_user_id")
	Long creatorUserId;

	@JsonProperty(value = "creator_username")
	String creatorUsername;

	@JsonProperty(value = "creator_display_name")
	String creatorDisplayName;

	@JsonProperty(value = "creator_avatar_url")
	String creatorAvatarUrl;

	@JsonProperty(value = "creator_email")
	String creatorEmail;

	@JsonProperty(value = "managers")
	List<LaboratoryManagerResponseDto> managers;

	@JsonProperty(value = "can_manage")
	Boolean canManage;

	@JsonProperty(value = "created_at")
	Instant createdAt;

}
