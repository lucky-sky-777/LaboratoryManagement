package com.thienbao.laboratorymanagement.backend.domain.org.dto.response;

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

@JsonPropertyOrder(value = {
		"organization_id",
		"members_count",
		"managers_count",
		"regular_members_count",
		"labs_count",
		"equipments_count",
		"pending_bookings_count",
		"pending_borrows_count",
		"pending_requests_count",
		"pending_invites_count",
		"my_role",
		"my_joined_at"
})
@JsonInclude(value = JsonInclude.Include.NON_NULL)
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class OrganizationSummaryResponseDto {

	@JsonProperty("organization_id")
	Long organizationId;

	@JsonProperty("members_count")
	long membersCount;

	@JsonProperty("managers_count")
	long managersCount;

	@JsonProperty("regular_members_count")
	long regularMembersCount;

	@JsonProperty("labs_count")
	long labsCount;

	@JsonProperty("equipments_count")
	long equipmentsCount;

	@JsonProperty("pending_bookings_count")
	long pendingBookingsCount;

	@JsonProperty("pending_borrows_count")
	long pendingBorrowsCount;

	@JsonProperty("pending_requests_count")
	long pendingRequestsCount;

	@JsonProperty("pending_invites_count")
	long pendingInvitesCount;

	@JsonProperty("my_role")
	String myRole;

	@JsonProperty("my_joined_at")
	java.time.Instant myJoinedAt;

}
