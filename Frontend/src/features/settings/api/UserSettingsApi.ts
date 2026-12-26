import type { ResponseDTO } from "../../../dto/ResponseDTO";
import { HttpService } from "../../../services/http/HttpService";
import type { ThemePreference } from "../../../hooks/useTheme";
import type { SystemSettings } from "../systemSettings";

export interface UserSettingsPayload {
  theme_mode: ThemePreference;
  settings: Partial<SystemSettings>;
  pinned_org_ids: number[];
}

export interface UserSettingsResponse {
  theme_mode: ThemePreference;
  settings: Partial<SystemSettings>;
  pinned_org_ids: number[];
  version: number;
  updated_at?: string | null;
}

export const UserSettingsApi = {
  get(signal?: AbortSignal): Promise<ResponseDTO<UserSettingsResponse>> {
    return HttpService.get<ResponseDTO<UserSettingsResponse>>(
      "/api/users/me/settings",
      { signal }
    );
  },

  update(
    payload: Partial<UserSettingsPayload>
  ): Promise<ResponseDTO<UserSettingsResponse>> {
    return HttpService.put<ResponseDTO<UserSettingsResponse>>(
      "/api/users/me/settings",
      payload
    );
  },

  reset(): Promise<ResponseDTO<UserSettingsResponse>> {
    return HttpService.delete<ResponseDTO<UserSettingsResponse>>(
      "/api/users/me/settings"
    );
  },
};
