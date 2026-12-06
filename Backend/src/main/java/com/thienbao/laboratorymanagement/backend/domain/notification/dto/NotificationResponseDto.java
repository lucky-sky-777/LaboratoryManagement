package com.thienbao.laboratorymanagement.backend.domain.notification.dto;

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
		"user_id",
		"type",
		"content",
		"ref_type",
		"ref_id",
		"is_read",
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
public class NotificationResponseDto {

	@JsonProperty("id")
	Long id;

	@JsonProperty("user_id")
	Long userId;

	@JsonProperty("type")
	String type;

	@JsonProperty("content")
	String content;

	@JsonProperty("ref_type")
	String refType;

	@JsonProperty("ref_id")
	Long refId;

	@JsonProperty("is_read")
	Boolean isRead;

	@JsonProperty("created_at")
	Instant createdAt;

}
