package com.thienbao.laboratorymanagement.backend.domain.user_settings.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.thienbao.laboratorymanagement.backend.common.annotation.DTO;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.FieldDefaults;

import java.util.List;
import java.util.Map;

@FieldDefaults(level = AccessLevel.PRIVATE)
@Setter
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@DTO
public class UpdateUserSettingsRequestDto {

	@JsonProperty("theme_mode")
	String themeMode;

	@JsonProperty("settings")
	Map<String, Object> settings;

	@JsonProperty("pinned_org_ids")
	List<Long> pinnedOrgIds;

}
