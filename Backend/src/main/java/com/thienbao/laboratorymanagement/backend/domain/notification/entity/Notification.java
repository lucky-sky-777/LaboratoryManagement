package com.thienbao.laboratorymanagement.backend.domain.notification.entity;

import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.time.Instant;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "notifications")
public class Notification {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id", nullable = false)
	Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "user_id", nullable = false)
	User user;

	@Column(name = "type", nullable = false)
	String type;

	@Column(name = "content", nullable = false)
	String content;

	@Column(name = "ref_type", nullable = true)
	String refType;

	@Column(name = "ref_id", nullable = true)
	Long refId;

	@Column(name = "is_read", nullable = false)
	@Builder.Default
	Boolean isRead = false;

	@Column(name = "created_at", nullable = false, insertable = false, updatable = false)
	Instant createdAt;

	@PrePersist
	public void prePersist() {
		if (isRead == null) {
			isRead = false;
		}
	}

	public void markAsRead() {
		this.isRead = true;
	}

	public static Notification create(User user, String type, String content, String refType, Long refId) {
		return Notification.builder()
				.user(user)
				.type(type)
				.content(content)
				.refType(refType)
				.refId(refId)
				.isRead(false)
				.createdAt(Instant.now())
				.build();
	}

}
