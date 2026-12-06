package com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.AssignLaboratoryManagerRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.dto.LaboratoryManagerResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.laboratory_manager.service.LaboratoryManagerService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations/{orgId}/laboratories/{labId}/managers")
@RestController
public class LaboratoryManagerController {

	LaboratoryManagerService laboratoryManagerService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@GetMapping
	public ResponseDTO<List<LaboratoryManagerResponseDto>> getLabManagers(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId
	) {
		List<LaboratoryManagerResponseDto> managers = laboratoryManagerService.getLabManagers(orgId, labId, getCurrentUserId());
		return ResponseDTO.ok("Get laboratory managers successful", managers);
	}

	@PostMapping
	public ResponseDTO<LaboratoryManagerResponseDto> assignLabManager(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@RequestBody AssignLaboratoryManagerRequestDto request
	) {
		LaboratoryManagerResponseDto response = laboratoryManagerService.assignLabManager(orgId, labId, request, getCurrentUserId());
		return ResponseDTO.ok("Assign laboratory manager successful", response);
	}

	@DeleteMapping("/{userId}")
	public ResponseDTO<Void> removeLabManager(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("userId") Long userId
	) {
		laboratoryManagerService.removeLabManager(orgId, labId, userId, getCurrentUserId());
		return ResponseDTO.ok("Remove laboratory manager successful");
	}

}
