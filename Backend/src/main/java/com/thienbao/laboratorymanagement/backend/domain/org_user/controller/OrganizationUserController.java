package com.thienbao.laboratorymanagement.backend.domain.org_user.controller;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.org.entity.Organization;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.AddMemberRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.OrganizationUserResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.PersonalWorkspaceSummaryDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.TransferOwnershipRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.dto.UpdateMemberRoleRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.org_user.entity.OrganizationUser;
import com.thienbao.laboratorymanagement.backend.domain.org_user.service.OrganizationUserService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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
public class OrganizationUserController {

	OrganizationUserService organizationUserService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@GetMapping("/{orgId}/members")
	public ResponseDTO<PageResponseDto<OrganizationUserResponseDto>> getOrganizationMembers(
			@PathVariable(name = "orgId") Long orgId,
			@RequestParam(name = "keyword", required = false) String keyword,
			@RequestParam(name = "role", required = false) OrganizationUser.Role role,
			@PageableDefault(page = 0, size = 10, sort = "joinedAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		Long currentUserId = getCurrentUserId();
		PageResponseDto<OrganizationUserResponseDto> members = organizationUserService.getOrganizationMembers(
				orgId, keyword, role, currentUserId, pageable
		);

		return ResponseDTO.<PageResponseDto<OrganizationUserResponseDto>>builder()
				.success(true)
				.message("Get organization members successful")
				.data(members)
				.build();
	}

	@GetMapping("/joined")
	public ResponseDTO<PageResponseDto<OrganizationUserResponseDto>> getMyJoinedOrganizations(
			@RequestParam(name = "keyword", required = false) String keyword,
			@RequestParam(name = "role_group", required = false) String roleGroup,
			@RequestParam(name = "privacy", required = false) Organization.Privacy privacy,
			@RequestParam(name = "sort_by", required = false) String sortBy,
			@PageableDefault(page = 0, size = 10) Pageable pageable
	) {
		Long currentUserId = getCurrentUserId();
		PageResponseDto<OrganizationUserResponseDto> myOrgs = organizationUserService.getMyOrganizations(
				currentUserId, keyword, roleGroup, privacy, sortBy, pageable
		);

		return ResponseDTO.<PageResponseDto<OrganizationUserResponseDto>>builder()
				.success(true)
				.message("Get my joined organizations successful")
				.data(myOrgs)
				.build();
	}

	@GetMapping("/my-summary")
	public ResponseDTO<PersonalWorkspaceSummaryDto> getPersonalWorkspaceSummary() {
		Long currentUserId = getCurrentUserId();
		PersonalWorkspaceSummaryDto summary = organizationUserService.getPersonalWorkspaceSummary(currentUserId);
		return ResponseDTO.ok("Get personal workspace summary successful", summary);
	}

	@PostMapping("/{orgId}/members")
	public ResponseDTO<OrganizationUserResponseDto> addMember(
			@PathVariable(name = "orgId") Long orgId,
			@RequestBody AddMemberRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationUserResponseDto response = organizationUserService.addMember(orgId, request, currentUserId);

		return ResponseDTO.<OrganizationUserResponseDto>builder()
				.success(true)
				.message("Add member successful")
				.data(response)
				.build();
	}

	@PatchMapping("/{orgId}/members/{userId}/role")
	public ResponseDTO<OrganizationUserResponseDto> updateMemberRole(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "userId") Long targetUserId,
			@RequestBody UpdateMemberRoleRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationUserResponseDto response = organizationUserService.updateMemberRole(
				orgId,
				targetUserId,
				request.getRole(),
				currentUserId
		);

		return ResponseDTO.<OrganizationUserResponseDto>builder()
				.success(true)
				.message("Update member role successful")
				.data(response)
				.build();
	}

	@DeleteMapping("/{orgId}/members/{userId}")
	public ResponseDTO<Void> removeMember(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "userId") Long targetUserId
	) {
		Long currentUserId = getCurrentUserId();
		organizationUserService.removeMember(orgId, targetUserId, currentUserId);

		return ResponseDTO.<Void>builder()
				.success(true)
				.message("Remove member successful")
				.build();
	}

	@PostMapping("/{orgId}/leave")
	public ResponseDTO<Void> leaveOrganization(
			@PathVariable(name = "orgId") Long orgId
	) {
		Long currentUserId = getCurrentUserId();
		organizationUserService.leaveOrganization(orgId, currentUserId);

		return ResponseDTO.<Void>builder()
				.success(true)
				.message("Leave organization successful")
				.build();
	}

	@PostMapping("/{orgId}/transfer-ownership")
	public ResponseDTO<OrganizationUserResponseDto> transferOwnership(
			@PathVariable(name = "orgId") Long orgId,
			@RequestBody TransferOwnershipRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		OrganizationUserResponseDto response = organizationUserService.transferOwnership(
				orgId,
				request.getNewOwnerUserId(),
				currentUserId
		);

		return ResponseDTO.<OrganizationUserResponseDto>builder()
				.success(true)
				.message("Transfer ownership successful")
				.data(response)
				.build();
	}

}
