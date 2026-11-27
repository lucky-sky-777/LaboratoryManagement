package com.thienbao.laboratorymanagement.backend.domain.org_invite.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.CreateInviteRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.dto.OrganizationInviteResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.entity.OrganizationInvite;
import com.thienbao.laboratorymanagement.backend.domain.org_invite.service.OrganizationInviteService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations")
@RestController
public class OrganizationInviteController {

	OrganizationInviteService organizationInviteService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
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
	public ResponseDTO<List<OrganizationInviteResponseDto>> getOrganizationInvites(
			@PathVariable(name = "orgId") Long orgId,
			@RequestParam(name = "status", required = false) OrganizationInvite.Status status
	) {
		Long currentUserId = getCurrentUserId();
		List<OrganizationInviteResponseDto> invites = organizationInviteService.getOrganizationInvites(
				orgId,
				status,
				currentUserId
		);

		return ResponseDTO.<List<OrganizationInviteResponseDto>>builder()
				.success(true)
				.message("Get organization invitations successful")
				.data(invites)
				.build();
	}

	@GetMapping("/invites/my")
	public ResponseDTO<List<OrganizationInviteResponseDto>> getMyInvites(
			@RequestParam(name = "status", required = false) OrganizationInvite.Status status
	) {
		Long currentUserId = getCurrentUserId();
		List<OrganizationInviteResponseDto> invites = organizationInviteService.getMyInvites(status, currentUserId);

		return ResponseDTO.<List<OrganizationInviteResponseDto>>builder()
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
