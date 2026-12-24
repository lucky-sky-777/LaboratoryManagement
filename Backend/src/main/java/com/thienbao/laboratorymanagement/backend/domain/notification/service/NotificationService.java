package com.thienbao.laboratorymanagement.backend.domain.notification.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.notification.dto.NotificationResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.notification.entity.Notification;
import com.thienbao.laboratorymanagement.backend.domain.notification.mapper.NotificationMapper;
import com.thienbao.laboratorymanagement.backend.domain.notification.repository.NotificationRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class NotificationService {

	NotificationRepository notificationRepository;
	NotificationMapper notificationMapper;

	@Transactional
	public void notify(User user, String type, String content, String refType, Long refId) {
		if (user == null) {
			return;
		}
		Notification notification = Notification.create(user, type, content, refType, refId);
		notificationRepository.save(notification);
	}

	@Transactional
	public void notifyUsers(Collection<User> users, String type, String content, String refType, Long refId) {
		if (users == null || users.isEmpty()) {
			return;
		}
		Map<Long, User> uniqueUsers = new LinkedHashMap<>();
		for (User user : users) {
			if (user != null && user.getId() != null) {
				uniqueUsers.putIfAbsent(user.getId(), user);
			}
		}
		if (uniqueUsers.isEmpty()) {
			return;
		}
		List<Notification> batch = uniqueUsers.values().stream()
				.map(u -> Notification.create(u, type, content, refType, refId))
				.toList();
		notificationRepository.saveAll(batch);
	}

	@Transactional(readOnly = true)
	public List<NotificationResponseDto> getMyNotifications(Long currentUserId, Boolean unreadOnly) {
		List<Notification> notifications = Boolean.TRUE.equals(unreadOnly)
				? notificationRepository.findAllByUserIdAndIsReadOrderByCreatedAtDesc(currentUserId, false)
				: notificationRepository.findAllByUserIdOrderByCreatedAtDesc(currentUserId);
		return notificationMapper.toDtoList(notifications);
	}

	@Transactional(readOnly = true)
	public long getUnreadCount(Long currentUserId) {
		return notificationRepository.countByUserIdAndIsReadFalse(currentUserId);
	}

	@Transactional
	public NotificationResponseDto markAsRead(Long notificationId, Long currentUserId) {
		Notification notification = notificationRepository.findByIdAndUserId(notificationId, currentUserId)
				.orElseThrow(() -> new GlobalException(GlobalException.Type.NOT_FOUND, "Notification not found"));
		notification.markAsRead();
		return notificationMapper.toDto(notificationRepository.save(notification));
	}

	@Transactional
	public int markAllAsRead(Long currentUserId) {
		return notificationRepository.markAllReadByUserId(currentUserId);
	}

}
