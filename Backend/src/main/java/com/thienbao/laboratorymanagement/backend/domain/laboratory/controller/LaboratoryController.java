package com.thienbao.laboratorymanagement.backend.domain.laboratory.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.CreateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.LaboratoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.UpdateLaboratoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.dto.UpdateLaboratoryStatusRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.entity.Laboratory;
import com.thienbao.laboratorymanagement.backend.domain.laboratory.service.LaboratoryService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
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
public class LaboratoryController {

	LaboratoryService laboratoryService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@PostMapping("/{orgId}/laboratories")
	public ResponseDTO<LaboratoryResponseDto> createLaboratory(
			@PathVariable(name = "orgId") Long orgId,
			@RequestBody CreateLaboratoryRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		LaboratoryResponseDto response = laboratoryService.createLaboratory(orgId, request, currentUserId);

		return ResponseDTO.<LaboratoryResponseDto>builder()
				.success(true)
				.message("Create laboratory successful")
				.data(response)
				.build();
	}

	@GetMapping("/{orgId}/laboratories")
	public ResponseDTO<List<LaboratoryResponseDto>> getOrganizationLaboratories(
			@PathVariable(name = "orgId") Long orgId,
			@RequestParam(name = "status", required = false) Laboratory.Status status
	) {
		Long currentUserId = getCurrentUserId();
		List<LaboratoryResponseDto> laboratories = laboratoryService.getOrganizationLaboratories(
				orgId,
				status,
				currentUserId
		);

		return ResponseDTO.<List<LaboratoryResponseDto>>builder()
				.success(true)
				.message("Get organization laboratories successful")
				.data(laboratories)
				.build();
	}

	@GetMapping("/{orgId}/laboratories/{labId}")
	public ResponseDTO<LaboratoryResponseDto> getLaboratoryById(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "labId") Long labId
	) {
		Long currentUserId = getCurrentUserId();
		LaboratoryResponseDto laboratory = laboratoryService.getLaboratoryById(orgId, labId, currentUserId);

		return ResponseDTO.<LaboratoryResponseDto>builder()
				.success(true)
				.message("Get laboratory successful")
				.data(laboratory)
				.build();
	}

	@PutMapping("/{orgId}/laboratories/{labId}")
	public ResponseDTO<LaboratoryResponseDto> updateLaboratory(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "labId") Long labId,
			@RequestBody UpdateLaboratoryRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		LaboratoryResponseDto response = laboratoryService.updateLaboratory(orgId, labId, request, currentUserId);

		return ResponseDTO.<LaboratoryResponseDto>builder()
				.success(true)
				.message("Update laboratory successful")
				.data(response)
				.build();
	}

	@PatchMapping("/{orgId}/laboratories/{labId}/status")
	public ResponseDTO<LaboratoryResponseDto> updateLaboratoryStatus(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "labId") Long labId,
			@RequestBody UpdateLaboratoryStatusRequestDto request
	) {
		Long currentUserId = getCurrentUserId();
		LaboratoryResponseDto response = laboratoryService.updateLaboratoryStatus(
				orgId,
				labId,
				request != null ? request.getStatus() : null,
				currentUserId
		);

		return ResponseDTO.<LaboratoryResponseDto>builder()
				.success(true)
				.message("Update laboratory status successful")
				.data(response)
				.build();
	}

	@DeleteMapping("/{orgId}/laboratories/{labId}")
	public ResponseDTO<Void> deleteLaboratory(
			@PathVariable(name = "orgId") Long orgId,
			@PathVariable(name = "labId") Long labId
	) {
		Long currentUserId = getCurrentUserId();
		laboratoryService.deleteLaboratory(orgId, labId, currentUserId);

		return ResponseDTO.<Void>builder()
				.success(true)
				.message("Delete laboratory successful")
				.build();
	}

}
