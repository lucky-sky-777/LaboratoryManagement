package com.thienbao.laboratorymanagement.backend.domain.audit_log.controller;

import com.thienbao.laboratorymanagement.backend.domain.audit_log.dto.AuditLogResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations/{orgId}/audit-logs")
@RestController
public class AuditLogController {

	AuditLogService auditLogService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@GetMapping
	public ResponseDTO<List<AuditLogResponseDto>> getAuditLogs(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "lab_id", required = false) Long labId,
			@RequestParam(name = "entity_type", required = false) String entityType,
			@RequestParam(name = "entity_id", required = false) Long entityId
	) {
		List<AuditLogResponseDto> logs = auditLogService.getOrganizationAuditLogs(
				orgId, labId, entityType, entityId, getCurrentUserId()
		);
		return ResponseDTO.ok("Get audit logs successful", logs);
	}

}
