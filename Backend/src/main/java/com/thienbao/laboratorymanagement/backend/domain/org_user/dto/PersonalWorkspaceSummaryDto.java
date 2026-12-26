package com.thienbao.laboratorymanagement.backend.domain.org_user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

@FieldDefaults(level = AccessLevel.PRIVATE)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PersonalWorkspaceSummaryDto {

	@JsonProperty("joined_orgs_count")
	long joinedOrgsCount;

	@JsonProperty("managed_orgs_count")
	long managedOrgsCount;

	@JsonProperty("member_orgs_count")
	long memberOrgsCount;

	@JsonProperty("pending_join_requests_count")
	long pendingJoinRequestsCount;

	@JsonProperty("pending_invites_count")
	long pendingInvitesCount;

	@JsonProperty("active_borrows_count")
	long activeBorrowsCount;

	@JsonProperty("overdue_borrows_count")
	long overdueBorrowsCount;

	@JsonProperty("total_borrows_count")
	long totalBorrowsCount;

	@JsonProperty("active_bookings_count")
	long activeBookingsCount;

	@JsonProperty("total_bookings_count")
	long totalBookingsCount;

}
