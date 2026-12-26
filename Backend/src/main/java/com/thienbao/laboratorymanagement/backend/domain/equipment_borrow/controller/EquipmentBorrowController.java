package com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.controller;

import com.thienbao.laboratorymanagement.backend.common.dto.PageResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.CreateEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.EquipmentBorrowResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.RejectEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.dto.ReturnEquipmentBorrowRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.entity.EquipmentBorrow;
import com.thienbao.laboratorymanagement.backend.domain.equipment_borrow.service.EquipmentBorrowService;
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

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api")
@RestController
public class EquipmentBorrowController {

	EquipmentBorrowService equipmentBorrowService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@GetMapping("/borrows/my")
	public ResponseDTO<PageResponseDto<EquipmentBorrowResponseDto>> getMyBorrows(
			@RequestParam(name = "status", required = false) EquipmentBorrow.Status status,
			@RequestParam(name = "statuses", required = false) List<EquipmentBorrow.Status> statuses,
			@RequestParam(name = "keyword", required = false) String keyword,
			@PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		PageResponseDto<EquipmentBorrowResponseDto> page = equipmentBorrowService.getMyBorrowsAcrossOrgs(
				status, statuses, keyword, getCurrentUserId(), pageable
		);
		return ResponseDTO.ok("Get my borrows successful", page);
	}

	@PostMapping("/organizations/{orgId}/equipments/{equipmentId}/borrows")
	public ResponseDTO<EquipmentBorrowResponseDto> createBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("equipmentId") Long equipmentId,
			@RequestBody CreateEquipmentBorrowRequestDto request
	) {
		EquipmentBorrowResponseDto created = equipmentBorrowService.createBorrow(
				orgId, equipmentId, request, getCurrentUserId()
		);
		return ResponseDTO.ok("Create equipment borrow request successful", created);
	}

	@GetMapping("/organizations/{orgId}/borrows")
	public ResponseDTO<PageResponseDto<EquipmentBorrowResponseDto>> getOrganizationBorrows(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "lab_id", required = false) Long labId,
			@RequestParam(name = "equipment_id", required = false) Long equipmentId,
			@RequestParam(name = "status", required = false) EquipmentBorrow.Status status,
			@RequestParam(name = "statuses", required = false) List<EquipmentBorrow.Status> statuses,
			@RequestParam(name = "mine_only", required = false) Boolean mineOnly,
			@RequestParam(name = "keyword", required = false) String keyword,
			@PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		PageResponseDto<EquipmentBorrowResponseDto> page = equipmentBorrowService.getOrganizationBorrows(
				orgId, labId, equipmentId, status, statuses, mineOnly, keyword, getCurrentUserId(), pageable
		);
		return ResponseDTO.ok("Get organization borrows successful", page);
	}

	@GetMapping("/organizations/{orgId}/borrows/my")
	public ResponseDTO<PageResponseDto<EquipmentBorrowResponseDto>> getMyOrganizationBorrows(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "status", required = false) EquipmentBorrow.Status status,
			@RequestParam(name = "statuses", required = false) List<EquipmentBorrow.Status> statuses,
			@RequestParam(name = "keyword", required = false) String keyword,
			@PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		PageResponseDto<EquipmentBorrowResponseDto> page = equipmentBorrowService.getOrganizationBorrows(
				orgId, null, null, status, statuses, true, keyword, getCurrentUserId(), pageable
		);
		return ResponseDTO.ok("Get my organization borrows successful", page);
	}

	@GetMapping("/organizations/{orgId}/borrows/{borrowId}")
	public ResponseDTO<EquipmentBorrowResponseDto> getBorrowById(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.getBorrowById(orgId, borrowId, getCurrentUserId());
		return ResponseDTO.ok("Get equipment borrow successful", dto);
	}

	@PostMapping("/organizations/{orgId}/borrows/{borrowId}/approve")
	public ResponseDTO<EquipmentBorrowResponseDto> approveBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.approveBorrow(orgId, borrowId, getCurrentUserId());
		return ResponseDTO.ok("Approve borrow request successful", dto);
	}

	@PostMapping("/organizations/{orgId}/borrows/{borrowId}/reject")
	public ResponseDTO<EquipmentBorrowResponseDto> rejectBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId,
			@RequestBody(required = false) RejectEquipmentBorrowRequestDto request
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.rejectBorrow(orgId, borrowId, request, getCurrentUserId());
		return ResponseDTO.ok("Reject borrow request successful", dto);
	}

	@PostMapping("/organizations/{orgId}/borrows/{borrowId}/cancel")
	public ResponseDTO<EquipmentBorrowResponseDto> cancelBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.cancelBorrow(orgId, borrowId, getCurrentUserId());
		return ResponseDTO.ok("Cancel borrow request successful", dto);
	}

	@PostMapping("/organizations/{orgId}/borrows/{borrowId}/hand-over")
	public ResponseDTO<EquipmentBorrowResponseDto> handOverBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.handOverBorrow(orgId, borrowId, getCurrentUserId());
		return ResponseDTO.ok("Hand over equipment successful", dto);
	}

	@PostMapping("/organizations/{orgId}/borrows/{borrowId}/return")
	public ResponseDTO<EquipmentBorrowResponseDto> returnBorrow(
			@PathVariable("orgId") Long orgId,
			@PathVariable("borrowId") Long borrowId,
			@RequestBody(required = false) ReturnEquipmentBorrowRequestDto request
	) {
		EquipmentBorrowResponseDto dto = equipmentBorrowService.returnBorrow(orgId, borrowId, request, getCurrentUserId());
		return ResponseDTO.ok("Return equipment successful", dto);
	}


	@GetMapping("/organizations/{orgId}/equipments/{equipmentId}/availability")
	public ResponseDTO<EquipmentBorrowService.Availability> availability(
			@PathVariable("orgId") Long orgId, @PathVariable("equipmentId") Long equipmentId,
			@RequestParam("start_at") java.time.Instant start, @RequestParam("end_at") java.time.Instant end) {
		return ResponseDTO.ok("Availability", equipmentBorrowService.availability(orgId, equipmentId, start, end, getCurrentUserId()));
	}
}
