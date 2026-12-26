package com.thienbao.laboratorymanagement.backend.domain.user_settings.service;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UpdateUserSettingsRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UserSettingsResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.entity.UserSettings;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.repository.UserSettingsRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@RequiredArgsConstructor
@Service
public class UserSettingsService {

	private static final String DEFAULT_THEME_MODE = "system";
	private static final int MAX_PINNED_ORGS = 100;

	private static final Set<String> ALLOWED_THEME_MODES = Set.of("light", "dark", "system");
	private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#[0-9A-Fa-f]{6}$");

	private static final Map<String, Set<String>> STRING_ENUM_RULES = Map.ofEntries(
			Map.entry("accentColor", Set.of("cobalt", "teal", "indigo", "slate", "custom")),
			Map.entry("fontScale", Set.of("sm", "md", "lg")),
			Map.entry("tableDensity", Set.of("compact", "default", "comfy")),
			Map.entry("defaultLandingRoute", Set.of("/", "/borrows", "/bookings", "/requests", "/invites")),
			Map.entry("defaultOrgSort", Set.of("name", "members", "joined_at")),
			Map.entry("defaultOrgFilter", Set.of("all", "managed", "joined")),
			Map.entry("defaultWorkflowScope", Set.of("AUTO", "MINE")),
			Map.entry("dateFormat", Set.of("dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd")),
			Map.entry("timeFormat", Set.of("24h", "12h")),
			Map.entry("defaultQrScanMode", Set.of("camera", "image", "manual")),
			Map.entry("qrErrorCorrectionLevel", Set.of("M", "Q", "H"))
	);

	private static final Map<String, Set<Integer>> INT_ENUM_RULES = Map.ofEntries(
			Map.entry("defaultPageSize", Set.of(10, 20, 50)),
			Map.entry("defaultStartOffsetMinutes", Set.of(15, 30, 60)),
			Map.entry("defaultBookingDurationHours", Set.of(1, 2, 4, 8)),
			Map.entry("defaultBorrowDurationHours", Set.of(2, 4, 24, 72, 168)),
			Map.entry("toastDurationSec", Set.of(0, 3, 5, 8)),
			Map.entry("notifPollIntervalSec", Set.of(0, 15, 30, 60, 120)),
			Map.entry("dataRefreshIntervalSec", Set.of(0, 30, 60, 120, 300))
	);

	private static final Set<String> BOOLEAN_KEYS = Set.of(
			"highContrast",
			"reduceMotion",
			"compactCards",
			"sidebarDefaultOpen",
			"showPendingBadges",
			"showNavCounts",
			"enableCommandPaletteShortcut",
			"confirmBeforeCancel",
			"qrStickerShowUuid",
			"qrScanFeedback",
			"notifUnreadOnlyDefault",
			"pausePollingWhenHidden",
			"browserNotificationsEnabled"
	);

	UserSettingsRepository userSettingsRepository;

	@Transactional(readOnly = true)
	public UserSettingsResponseDto getSettings(Long userId) {
		return userSettingsRepository.findById(userId)
				.map(this::toResponseDto)
				.orElseGet(this::defaultResponse);
	}

	@Transactional
	public UserSettingsResponseDto updateSettings(Long userId, UpdateUserSettingsRequestDto request) {
		if (request == null) {
			throw new GlobalException(GlobalException.Type.INVALID_REQUEST, "Dữ liệu cài đặt không hợp lệ.");
		}

		UserSettings existing = userSettingsRepository.findById(userId).orElse(null);

		String nextThemeMode = existing != null && existing.getThemeMode() != null
				? existing.getThemeMode()
				: DEFAULT_THEME_MODE;
		if (request.getThemeMode() != null) {
			String normalizedTheme = request.getThemeMode().trim().toLowerCase();
			if (!ALLOWED_THEME_MODES.contains(normalizedTheme)) {
				throw new GlobalException(
						GlobalException.Type.INVALID_REQUEST,
						"Chế độ giao diện không hợp lệ. Chỉ chấp nhận: light, dark, system."
				);
			}
			nextThemeMode = normalizedTheme;
		}

		Map<String, Object> nextSettings = new LinkedHashMap<>();
		if (existing != null && existing.getSettings() != null) {
			nextSettings.putAll(sanitizeSettingsMap(existing.getSettings()));
		}
		if (request.getSettings() != null) {
			nextSettings.putAll(sanitizeSettingsMap(request.getSettings()));
		}

		List<Long> nextPinnedOrgIds = existing != null && existing.getPinnedOrgIds() != null
				? sanitizePinnedOrgIds(existing.getPinnedOrgIds())
				: new ArrayList<>();
		if (request.getPinnedOrgIds() != null) {
			nextPinnedOrgIds = sanitizePinnedOrgIds(request.getPinnedOrgIds());
		}

		int nextVersion = existing != null && existing.getVersion() != null
				? existing.getVersion() + 1
				: 1;

		UserSettings entity = existing != null
				? existing
				: UserSettings.builder().userId(userId).build();

		entity.setThemeMode(nextThemeMode);
		entity.setSettings(nextSettings);
		entity.setPinnedOrgIds(nextPinnedOrgIds);
		entity.setVersion(nextVersion);
		entity.setUpdatedAt(Instant.now());

		UserSettings saved = userSettingsRepository.save(entity);
		return toResponseDto(saved);
	}

	@Transactional
	public UserSettingsResponseDto resetSettings(Long userId) {
		userSettingsRepository.findById(userId).ifPresent(userSettingsRepository::delete);
		return defaultResponse();
	}

	private Map<String, Object> sanitizeSettingsMap(Map<String, Object> raw) {
		Map<String, Object> sanitized = new LinkedHashMap<>();
		for (Map.Entry<String, Object> entry : raw.entrySet()) {
			String key = entry.getKey();
			Object value = entry.getValue();
			if (key == null || value == null) {
				continue;
			}

			Set<String> allowedStrings = STRING_ENUM_RULES.get(key);
			if (allowedStrings != null) {
				if (value instanceof String str && allowedStrings.contains(str)) {
					sanitized.put(key, str);
				}
				continue;
			}

			Set<Integer> allowedInts = INT_ENUM_RULES.get(key);
			if (allowedInts != null) {
				Integer parsedInt = toExactInteger(value);
				if (parsedInt != null && allowedInts.contains(parsedInt)) {
					sanitized.put(key, parsedInt);
				}
				continue;
			}

			if (BOOLEAN_KEYS.contains(key) && value instanceof Boolean boolVal) {
				sanitized.put(key, boolVal);
				continue;
			}

			if ("customAccentHex".equals(key) && value instanceof String hexStr) {
				String trimmed = hexStr.trim();
				if (HEX_COLOR_PATTERN.matcher(trimmed).matches()) {
					sanitized.put(key, trimmed.toUpperCase(Locale.ROOT));
				}
			}
		}
		return sanitized;
	}

	private List<Long> sanitizePinnedOrgIds(List<Long> raw) {
		Set<Long> unique = new LinkedHashSet<>();
		for (Long id : raw) {
			if (id != null && id > 0) {
				unique.add(id);
				if (unique.size() >= MAX_PINNED_ORGS) {
					break;
				}
			}
		}
		return new ArrayList<>(unique);
	}

	private Integer toExactInteger(Object value) {
		if (value instanceof Integer i) {
			return i;
		}
		if (value instanceof Long l && l >= Integer.MIN_VALUE && l <= Integer.MAX_VALUE) {
			return l.intValue();
		}
		if (value instanceof Double d && Double.isFinite(d) && d == Math.rint(d)
				&& d >= Integer.MIN_VALUE && d <= Integer.MAX_VALUE) {
			return d.intValue();
		}
		return null;
	}

	private UserSettingsResponseDto toResponseDto(UserSettings entity) {
		return UserSettingsResponseDto.builder()
				.themeMode(entity.getThemeMode() != null ? entity.getThemeMode() : DEFAULT_THEME_MODE)
				.settings(entity.getSettings() != null ? new LinkedHashMap<>(sanitizeSettingsMap(entity.getSettings())) : new LinkedHashMap<>())
				.pinnedOrgIds(entity.getPinnedOrgIds() != null ? sanitizePinnedOrgIds(entity.getPinnedOrgIds()) : new ArrayList<>())
				.version(entity.getVersion() != null ? entity.getVersion() : 1)
				.updatedAt(entity.getUpdatedAt())
				.build();
	}

	private UserSettingsResponseDto defaultResponse() {
		return UserSettingsResponseDto.builder()
				.themeMode(DEFAULT_THEME_MODE)
				.settings(new LinkedHashMap<>())
				.pinnedOrgIds(new ArrayList<>())
				.version(0)
				.build();
	}

}
