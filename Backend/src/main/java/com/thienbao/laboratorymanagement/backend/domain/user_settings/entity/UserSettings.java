package com.thienbao.laboratorymanagement.backend.domain.user_settings.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Entity
@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "user_settings")
public class UserSettings {

	@Id
	@Column(name = "user_id", nullable = false)
	Long userId;

	@Column(name = "theme_mode", nullable = false)
	@Builder.Default
	String themeMode = "system";

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "settings", nullable = false, columnDefinition = "jsonb")
	@Builder.Default
	Map<String, Object> settings = new LinkedHashMap<>();

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "pinned_org_ids", nullable = false, columnDefinition = "jsonb")
	@Builder.Default
	List<Long> pinnedOrgIds = new ArrayList<>();

	@Column(name = "version", nullable = false)
	@Builder.Default
	Integer version = 1;

	@Column(name = "updated_at", nullable = false)
	Instant updatedAt;

	@PrePersist
	public void prePersist() {
		if (themeMode == null || themeMode.isBlank()) {
			themeMode = "system";
		}
		if (settings == null) {
			settings = new LinkedHashMap<>();
		}
		if (pinnedOrgIds == null) {
			pinnedOrgIds = new ArrayList<>();
		}
		if (version == null || version < 1) {
			version = 1;
		}
		if (updatedAt == null) {
			updatedAt = Instant.now();
		}
	}

	@PreUpdate
	public void preUpdate() {
		updatedAt = Instant.now();
	}

}
