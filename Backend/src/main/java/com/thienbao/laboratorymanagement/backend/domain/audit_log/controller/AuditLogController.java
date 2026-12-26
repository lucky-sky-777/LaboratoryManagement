package com.thienbao.laboratorymanagement.backend.domain.audit_log.controller;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.dto.AuditLogResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.audit_log.service.AuditLogService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations/{orgId}/audit-logs")
@RestController
public class AuditLogController {

	AuditLogService auditLogService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@GetMapping
	public ResponseDTO<PageResponseDto<AuditLogResponseDto>> getAuditLogs(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "lab_id", required = false) Long labId,
			@RequestParam(name = "entity_type", required = false) String entityType,
			@RequestParam(name = "entity_id", required = false) Long entityId,
			@PageableDefault(page = 0, size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		PageResponseDto<AuditLogResponseDto> logs = auditLogService.getOrganizationAuditLogs(
				orgId, labId, entityType, entityId, getCurrentUserId(), pageable
		);
		return ResponseDTO.ok("Get audit logs successful", logs);
	}

}
