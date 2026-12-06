package com.thienbao.laboratorymanagement.backend.domain.notification.repository;

import com.thienbao.laboratorymanagement.backend.domain.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

	List<Notification> findAllByUserIdOrderByCreatedAtDesc(Long userId);

	List<Notification> findAllByUserIdAndIsReadOrderByCreatedAtDesc(Long userId, Boolean isRead);

	long countByUserIdAndIsReadFalse(Long userId);

	Optional<Notification> findByIdAndUserId(Long id, Long userId);

	@Modifying
	@Query("update Notification n set n.isRead = true where n.user.id = :userId and n.isRead = false")
	int markAllReadByUserId(@Param("userId") Long userId);

}
