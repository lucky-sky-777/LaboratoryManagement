package com.thienbao.laboratorymanagement.backend.domain.equipment_category.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.JwtService;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto.EquipmentCategoryRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.dto.EquipmentCategoryResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.equipment_category.service.EquipmentCategoryService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/organizations/{orgId}")
@RestController
public class EquipmentCategoryController {

	EquipmentCategoryService equipmentCategoryService;
	AuthService authService;
	JwtService jwtService;

	private Long getCurrentUserId() {
		Authentication authentication = authService.getAuthentication();
		return jwtService.extractUserIdFromAuthentication(authentication);
	}

	@GetMapping("/categories")
	public ResponseDTO<List<EquipmentCategoryResponseDto>> getCategoriesByOrg(@PathVariable("orgId") Long orgId) {
		List<EquipmentCategoryResponseDto> categories = equipmentCategoryService.getCategoriesByOrganization(orgId, getCurrentUserId());
		return ResponseDTO.ok("Get organization categories successful", categories);
	}

	@GetMapping("/laboratories/{labId}/categories")
	public ResponseDTO<List<EquipmentCategoryResponseDto>> getCategoriesByLab(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId
	) {
		List<EquipmentCategoryResponseDto> categories = equipmentCategoryService.getCategoriesByLaboratory(orgId, labId, getCurrentUserId());
		return ResponseDTO.ok("Get laboratory categories successful", categories);
	}

	@PostMapping("/laboratories/{labId}/categories")
	public ResponseDTO<EquipmentCategoryResponseDto> createCategory(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@RequestBody EquipmentCategoryRequestDto request
	) {
		EquipmentCategoryResponseDto created = equipmentCategoryService.createCategory(orgId, labId, request, getCurrentUserId());
		return ResponseDTO.ok("Create equipment category successful", created);
	}

	@PutMapping("/laboratories/{labId}/categories/{categoryId}")
	public ResponseDTO<EquipmentCategoryResponseDto> updateCategory(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("categoryId") Long categoryId,
			@RequestBody EquipmentCategoryRequestDto request
	) {
		EquipmentCategoryResponseDto updated = equipmentCategoryService.updateCategory(orgId, labId, categoryId, request, getCurrentUserId());
		return ResponseDTO.ok("Update equipment category successful", updated);
	}

	@DeleteMapping("/laboratories/{labId}/categories/{categoryId}")
	public ResponseDTO<Void> deleteCategory(
			@PathVariable("orgId") Long orgId,
			@PathVariable("labId") Long labId,
			@PathVariable("categoryId") Long categoryId
	) {
		equipmentCategoryService.deleteCategory(orgId, labId, categoryId, getCurrentUserId());
		return ResponseDTO.ok("Delete equipment category successful");
	}

}
