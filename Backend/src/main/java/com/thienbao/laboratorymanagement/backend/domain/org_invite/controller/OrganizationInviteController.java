package com.thienbao.laboratorymanagement.backend.domain.org_invite.controller;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.CreateInviteRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.OrganizationInviteResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.service.OrganizationInviteService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations")
@RestController
public class OrganizationInviteController {

	OrganizationInviteService organizationInviteService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@PostMapping("/{orgId}/invites")
	public ResponseDTO<OrganizationInviteResponseDto> sendInvite(
			@PathVariable(name = "orgId") Long orgId,
			@RequestBody CreateInviteRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationInviteResponseDto response = organizationInviteService.sendInvite(orgId, request, currentUserId);

		return ResponseDTO.<OrganizationInviteResponseDto>builder()
				.success(true)
				.message("Send invitation successful")
				.data(response)
				.build();
	}

	@GetMapping("/{orgId}/invites")
	public ResponseDTO<PageResponseDto<OrganizationInviteResponseDto>> getOrganizationInvites(
			@PathVariable(name = "orgId") Long orgId,
			@RequestParam(name = "status", required = false) OrganizationInvite.Status status,
			@PageableDefault(page = 0, size = 10, sort = "sentAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		Long currentUserId = getCurrentUserId();
		PageResponseDto<OrganizationInviteResponseDto> invites = organizationInviteService.getOrganizationInvites(
				orgId,
				status,
				currentUserId,
				pageable
		);

		return ResponseDTO.<PageResponseDto<OrganizationInviteResponseDto>>builder()
				.success(true)
				.message("Get organization invitations successful")
				.data(invites)
				.build();
	}

	@GetMapping("/invites/my")
	public ResponseDTO<PageResponseDto<OrganizationInviteResponseDto>> getMyInvites(
			@RequestParam(name = "status", required = false) OrganizationInvite.Status status,
			@PageableDefault(page = 0, size = 10, sort = "sentAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		Long currentUserId = getCurrentUserId();
		PageResponseDto<OrganizationInviteResponseDto> invites = organizationInviteService.getMyInvites(
				status,
				currentUserId,
				pageable
		);

		return ResponseDTO.<PageResponseDto<OrganizationInviteResponseDto>>builder()
				.success(true)
				.message("Get my invitations successful")
				.data(invites)
				.build();
	}

	@PostMapping("/invites/{inviteId}/approve")
	public ResponseDTO<OrganizationInviteResponseDto> approveInvite(
			@PathVariable(name = "inviteId") Long inviteId
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationInviteResponseDto response = organizationInviteService.approveInvite(inviteId, currentUserId);

		return ResponseDTO.<OrganizationInviteResponseDto>builder()
				.success(true)
				.message("Approve invitation successful")
				.data(response)
				.build();
	}

	@PostMapping("/invites/{inviteId}/reject")
	public ResponseDTO<OrganizationInviteResponseDto> rejectInvite(
			@PathVariable(name = "inviteId") Long inviteId
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationInviteResponseDto response = organizationInviteService.rejectInvite(inviteId, currentUserId);

		return ResponseDTO.<OrganizationInviteResponseDto>builder()
				.success(true)
				.message("Reject invitation successful")
				.data(response)
				.build();
	}

	@PostMapping("/invites/{inviteId}/cancel")
	public ResponseDTO<OrganizationInviteResponseDto> cancelInvite(
			@PathVariable(name = "inviteId") Long inviteId
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationInviteResponseDto response = organizationInviteService.cancelInvite(inviteId, currentUserId);

		return ResponseDTO.<OrganizationInviteResponseDto>builder()
				.success(true)
				.message("Cancel invitation successful")
				.data(response)
				.build();
	}

}
