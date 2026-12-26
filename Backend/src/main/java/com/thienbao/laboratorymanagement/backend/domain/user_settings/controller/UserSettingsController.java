package com.thienbao.laboratorymanagement.backend.domain.user_settings.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UpdateUserSettingsRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UserSettingsResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.service.UserSettingsService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/users/me/settings")
@RestController
public class UserSettingsController {

	UserSettingsService userSettingsService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@GetMapping
	public ResponseDTO<UserSettingsResponseDto> getMySettings() {
		UserSettingsResponseDto response = userSettingsService.getSettings(getCurrentUserId());
		return ResponseDTO.ok("Get user settings successful", response);
	}

	@PutMapping
	public ResponseDTO<UserSettingsResponseDto> updateMySettings(
			@RequestBody UpdateUserSettingsRequestDto request
	) {
		UserSettingsResponseDto response = userSettingsService.updateSettings(getCurrentUserId(), request);
		return ResponseDTO.ok("Cập nhật cài đặt thành công", response);
	}

	@DeleteMapping
	public ResponseDTO<UserSettingsResponseDto> resetMySettings() {
		UserSettingsResponseDto response = userSettingsService.resetSettings(getCurrentUserId());
		return ResponseDTO.ok("Đã khôi phục cài đặt mặc định", response);
	}

}
