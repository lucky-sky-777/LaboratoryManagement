package com.thienbao.laboratorymanagement.backend.domain.org_invite.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@JsonPropertyOrder(value = {
		"id",
		"organization_id",
		"organization_name",
		"organization_code",
		"sender_user_id",
		"sender_username",
		"sender_display_name",
		"sender_avatar_url",
		"sender_email",
		"receiver_user_id",
		"receiver_username",
		"receiver_display_name",
		"receiver_avatar_url",
		"receiver_email",
		"status",
		"sent_at",
		"responded_at"
})
@JsonInclude(value = JsonInclude.Include.NON_NULL)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class OrganizationInviteResponseDto {

	@JsonProperty(value = "id")
	Long id;

	@JsonProperty(value = "organization_id")
	Long organizationId;

	@JsonProperty(value = "organization_name")
	String organizationName;

	@JsonProperty(value = "organization_code")
	String organizationCode;

	@JsonProperty(value = "sender_user_id")
	Long senderUserId;

	@JsonProperty(value = "sender_username")
	String senderUsername;

	@JsonProperty(value = "sender_display_name")
	String senderDisplayName;

	@JsonProperty(value = "sender_avatar_url")
	String senderAvatarUrl;

	@JsonProperty(value = "sender_email")
	String senderEmail;

	@JsonProperty(value = "receiver_user_id")
	Long receiverUserId;

	@JsonProperty(value = "receiver_username")
	String receiverUsername;

	@JsonProperty(value = "receiver_display_name")
	String receiverDisplayName;

	@JsonProperty(value = "receiver_avatar_url")
	String receiverAvatarUrl;

	@JsonProperty(value = "receiver_email")
	String receiverEmail;

	@JsonProperty(value = "status")
	OrganizationInvite.Status status;

	@JsonProperty(value = "sent_at")
	Instant sentAt;

	@JsonProperty(value = "responded_at")
	Instant respondedAt;

}
