package com.thienbao.laboratorymanagement.backend.domain.notification.controller;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.ResponseDTO;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.AuthService;
import com.thienbao.laboratorymanagement.backend.domain.notification.dto.MarkReadCountResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.notification.dto.NotificationResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.notification.dto.UnreadCountResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.notification.service.NotificationService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@PreAuthorize("@TokenSecurity.isValid()")
@RequestMapping("/api/notifications")
@RestController
public class NotificationController {

	NotificationService notificationService;
	AuthService authService;

	private Long getCurrentUserId() {
		return authService.getAuthenticatedUserId();
	}

	@GetMapping
	public ResponseDTO<List<NotificationResponseDto>> getMyNotifications(
			@RequestParam(name = "unread_only", required = false) Boolean unreadOnly
	) {
		List<NotificationResponseDto> list = notificationService.getMyNotifications(getCurrentUserId(), unreadOnly);
		return ResponseDTO.ok("Get notifications successful", list);
	}

	@GetMapping("/unread-count")
	public ResponseDTO<UnreadCountResponseDto> getUnreadCount() {
		long count = notificationService.getUnreadCount(getCurrentUserId());
		return ResponseDTO.ok(
				"Get unread notification count successful",
				UnreadCountResponseDto.builder().unreadCount(count).build()
		);
	}

	@PatchMapping("/{id}/read")
	public ResponseDTO<NotificationResponseDto> markAsRead(@PathVariable("id") Long id) {
		NotificationResponseDto updated = notificationService.markAsRead(id, getCurrentUserId());
		return ResponseDTO.ok("Notification marked as read", updated);
	}

	@PatchMapping("/read-all")
	public ResponseDTO<MarkReadCountResponseDto> markAllAsRead() {
		int updated = notificationService.markAllAsRead(getCurrentUserId());
		return ResponseDTO.ok(
				"All notifications marked as read",
				MarkReadCountResponseDto.builder().updatedCount(updated).build()
		);
	}

}
