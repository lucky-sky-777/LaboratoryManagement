package com.thienbao.laboratorymanagement.backend;

import com.thienbao.laboratorymanagement.backend.common.exception.entity.GlobalException;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.dto.request.SignUpRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.entity.User;
import com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.UserService;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UpdateUserSettingsRequestDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.dto.UserSettingsResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.user_settings.service.UserSettingsService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Transactional
class UserSettingsServiceTest extends IsolatedDatabaseTest {

	@BeforeEach
	void timestampDefault(@Autowired JdbcTemplate jdbc) {
		jdbc.execute("alter table users alter column joined_at set default now()");
	}

	@Autowired
	UserService userService;

	@Autowired
	UserSettingsService userSettingsService;

	@MockitoBean
	com.thienbao.laboratorymanagement.backend.domain.auth.internal.service.EmailSenderService emailSenderService;

	private User createUser() {
		String suffix = UUID.randomUUID().toString().substring(0, 8);
		SignUpRequestDto request = SignUpRequestDto.builder()
				.username("settings_" + suffix)
				.password("Password123!")
				.displayName("User " + suffix)
				.email("settings_" + suffix + "@example.com")
				.build();
		return userService.createUser(request);
	}

	@Test
	void returnsDefaultsWhenUserHasNoSavedSettings() {
		User user = createUser();
		UserSettingsResponseDto dto = userSettingsService.getSettings(user.getId());

		Assertions.assertEquals("system", dto.getThemeMode());
		Assertions.assertEquals(0, dto.getVersion());
		Assertions.assertTrue(dto.getSettings().isEmpty());
		Assertions.assertTrue(dto.getPinnedOrgIds().isEmpty());
		Assertions.assertNull(dto.getUpdatedAt());
	}

	@Test
	void mergesSanitizedSettingsIncrementsVersionAndIsolatesUsers() {
		User userA = createUser();
		User userB = createUser();

		Map<String, Object> firstPatch = new LinkedHashMap<>();
		firstPatch.put("accentColor", "teal");
		firstPatch.put("defaultPageSize", 20);
		firstPatch.put("highContrast", true);
		firstPatch.put("unknownKey", "evil");
		firstPatch.put("fontScale", "huge-invalid");
		firstPatch.put("toastDurationSec", 999);
		firstPatch.put("reduceMotion", "yes");

		UserSettingsResponseDto saved1 = userSettingsService.updateSettings(
				userA.getId(),
				UpdateUserSettingsRequestDto.builder()
						.themeMode("dark")
						.settings(firstPatch)
						.pinnedOrgIds(Arrays.asList(5L, 2L, 5L, -1L, 0L, null, 9L))
						.build()
		);

		Assertions.assertEquals("dark", saved1.getThemeMode());
		Assertions.assertEquals(1, saved1.getVersion());
		Assertions.assertNotNull(saved1.getUpdatedAt());
		Assertions.assertEquals("teal", saved1.getSettings().get("accentColor"));
		Assertions.assertEquals(20, saved1.getSettings().get("defaultPageSize"));
		Assertions.assertEquals(true, saved1.getSettings().get("highContrast"));
		Assertions.assertFalse(saved1.getSettings().containsKey("unknownKey"));
		Assertions.assertFalse(saved1.getSettings().containsKey("fontScale"));
		Assertions.assertFalse(saved1.getSettings().containsKey("toastDurationSec"));
		Assertions.assertFalse(saved1.getSettings().containsKey("reduceMotion"));
		Assertions.assertEquals(List.of(5L, 2L, 9L), saved1.getPinnedOrgIds());

		// Partial second update preserves previously saved keys and pins, and validates custom hex
		Map<String, Object> secondPatch = new LinkedHashMap<>();
		secondPatch.put("dateFormat", "yyyy-MM-dd");
		secondPatch.put("timeFormat", "12h");
		secondPatch.put("accentColor", "custom");
		secondPatch.put("customAccentHex", "#0ea5e9");
		UserSettingsResponseDto saved2 = userSettingsService.updateSettings(
				userA.getId(),
				UpdateUserSettingsRequestDto.builder()
						.settings(secondPatch)
						.build()
		);
		Assertions.assertEquals(2, saved2.getVersion());
		Assertions.assertEquals("dark", saved2.getThemeMode());
		Assertions.assertEquals("custom", saved2.getSettings().get("accentColor"));
		Assertions.assertEquals("#0EA5E9", saved2.getSettings().get("customAccentHex"));
		Assertions.assertEquals("yyyy-MM-dd", saved2.getSettings().get("dateFormat"));
		Assertions.assertEquals("12h", saved2.getSettings().get("timeFormat"));
		Assertions.assertEquals(List.of(5L, 2L, 9L), saved2.getPinnedOrgIds());

		// Invalid hex values are ignored without overwriting existing valid customAccentHex
		UserSettingsResponseDto saved3 = userSettingsService.updateSettings(
				userA.getId(),
				UpdateUserSettingsRequestDto.builder()
						.settings(Map.of("customAccentHex", "javascript:alert(1)"))
						.build()
		);
		Assertions.assertEquals("#0EA5E9", saved3.getSettings().get("customAccentHex"));

		// User B remains completely isolated
		UserSettingsResponseDto userBDto = userSettingsService.getSettings(userB.getId());
		Assertions.assertEquals(0, userBDto.getVersion());
		Assertions.assertEquals("system", userBDto.getThemeMode());
		Assertions.assertTrue(userBDto.getSettings().isEmpty());
	}

	@Test
	void rejectsInvalidThemeModeAndSupportsReset() {
		User user = createUser();

		Assertions.assertThrows(GlobalException.class, () ->
				userSettingsService.updateSettings(
						user.getId(),
						UpdateUserSettingsRequestDto.builder().themeMode("midnight").build()
				)
		);

		userSettingsService.updateSettings(
				user.getId(),
				UpdateUserSettingsRequestDto.builder()
						.themeMode("light")
						.settings(Map.of("accentColor", "indigo"))
						.pinnedOrgIds(List.of(10L))
						.build()
		);

		UserSettingsResponseDto reset = userSettingsService.resetSettings(user.getId());
		Assertions.assertEquals(0, reset.getVersion());
		Assertions.assertEquals("system", reset.getThemeMode());
		Assertions.assertTrue(reset.getSettings().isEmpty());
		Assertions.assertTrue(reset.getPinnedOrgIds().isEmpty());

		UserSettingsResponseDto afterReset = userSettingsService.getSettings(user.getId());
		Assertions.assertEquals(0, afterReset.getVersion());
	}

}
