package com.thienbao.laboratorymanagement.backend.domain.equipment.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.CreateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.EquipmentResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.dto.UpdateEquipmentRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment.entity.Equipment;
import com.thienbao.laboratorymanagement.backend.domain.equipment.service.EquipmentService;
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
@RequestMapping("/api/organizations/{orgId}")
@RestController
public class EquipmentController {

	EquipmentService equipmentService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@GetMapping("/equipments")
	public ResponseDTO<List<EquipmentResponseDto>> getOrganizationEquipments(
			@PathVariable("orgId") Long orgId,
			@RequestParam(name = "lab_id", required = false) Long labId,
			@RequestParam(name = "category_id", required = false) Long categoryId,
			@RequestParam(name = "status", required = false) Equipment.Status status,
			@RequestParam(name = "keyword", required = false) String keyword
	) {
		List<EquipmentResponseDto> list = equipmentService.getEquipments(
				orgId, labId, categoryId, status, keyword, getCurrentUserId()
		);
		return ResponseDTO.ok("Get equipments successful", list);
	}

	@GetMapping("/equipments/{equipmentId}")
	public ResponseDTO<EquipmentResponseDto> getEquipmentById(
			@PathVariable("orgId") Long orgId,
			@PathVariable("equipmentId") Long equipmentId
	) {
		EquipmentResponseDto dto = equipmentService.getEquipmentById(orgId, equipmentId, getCurrentUserId());
		return ResponseDTO.ok("Get equipment successful", dto);
	}

	@GetMapping("/equipments/qr/{qrCode}")
	public ResponseDTO<EquipmentResponseDto> getEquipmentByQrCode(
			@PathVariable("orgId") Long orgId,
			@PathVariable("qrCode") String qrCode
	) {
		EquipmentResponseDto dto = equipmentService.getEquipmentByQrCode(orgId, qrCode, getCurrentUserId());
		return ResponseDTO.ok("Get equipment by QR code successful", dto);
	}

	@GetMapping("/laboratories/{labId}/equipments")
	public ResponseDTO<List<EquipmentResponseDto>> getLaboratoryEquipments(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@RequestParam(name = "category_id", required = false) Long categoryId,
			@RequestParam(name = "status", required = false) Equipment.Status status,
			@RequestParam(name = "keyword", required = false) String keyword
	) {
		List<EquipmentResponseDto> list = equipmentService.getEquipments(
				orgId, labId, categoryId, status, keyword, getCurrentUserId()
		);
		return ResponseDTO.ok("Get laboratory equipments successful", list);
	}

	@PostMapping("/laboratories/{labId}/equipments")
	public ResponseDTO<EquipmentResponseDto> createEquipment(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@RequestBody CreateEquipmentRequestDto request
	) {
		EquipmentResponseDto created = equipmentService.createEquipment(orgId, labId, request, getCurrentUserId());
		return ResponseDTO.ok("Create equipment successful", created);
	}

	@PutMapping("/laboratories/{labId}/equipments/{equipmentId}")
	public ResponseDTO<EquipmentResponseDto> updateEquipment(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("equipmentId") Long equipmentId,
			@RequestBody UpdateEquipmentRequestDto request
	) {
		EquipmentResponseDto updated = equipmentService.updateEquipment(orgId, labId, equipmentId, request, getCurrentUserId());
		return ResponseDTO.ok("Update equipment successful", updated);
	}

	@PatchMapping("/laboratories/{labId}/equipments/{equipmentId}/status")
	public ResponseDTO<EquipmentResponseDto> updateEquipmentStatus(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("equipmentId") Long equipmentId,
			@RequestBody UpdateEquipmentRequestDto request
	) {
		UpdateEquipmentRequestDto statusOnly = UpdateEquipmentRequestDto.builder()
				.status(request != null ? request.getStatus() : null)
				.maintenanceQuantity(request != null ? request.getMaintenanceQuantity() : null)
				.brokenQuantity(request != null ? request.getBrokenQuantity() : null)
				.build();
		EquipmentResponseDto updated = equipmentService.updateEquipment(orgId, labId, equipmentId, statusOnly, getCurrentUserId());
		return ResponseDTO.ok("Update equipment status successful", updated);
	}

	@PostMapping("/laboratories/{labId}/equipments/{equipmentId}/qr/regenerate")
	public ResponseDTO<EquipmentResponseDto> regenerateEquipmentQrCode(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("equipmentId") Long equipmentId
	) {
		EquipmentResponseDto updated = equipmentService.regenerateQrCode(orgId, labId, equipmentId, getCurrentUserId());
		return ResponseDTO.ok("Regenerate equipment QR code successful", updated);
	}

	@DeleteMapping("/laboratories/{labId}/equipments/{equipmentId}")
	public ResponseDTO<Void> deleteEquipment(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("equipmentId") Long equipmentId
	) {
		equipmentService.deleteEquipment(orgId, labId, equipmentId, getCurrentUserId());
		return ResponseDTO.ok("Delete equipment successful");
	}

}
