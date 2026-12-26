// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import {
  DEFAULT_SYSTEM_SETTINGS,
  clearPinnedOrgIds,
  getSystemSettings,
  loadPinnedOrgIds,
  resetSystemSettings,
  savePinnedOrgIds,
  updateSystemSettings,
} from "../src/features/settings/systemSettings";
import { applyTheme, getSavedThemePreference } from "../src/hooks/useTheme";
import { UserSettingsApi } from "../src/features/settings/api/UserSettingsApi";
import {
  pullUserSettingsFromServer,
  resetSyncedUserSettings,
  startSettingsSyncForUser,
  stopSettingsSync,
} from "../src/features/settings/settingsSync";

vi.mock("../src/features/settings/api/UserSettingsApi", () => ({
  UserSettingsApi: {
    get: vi.fn(),
    update: vi.fn(),
    reset: vi.fn(),
  },
}));

const mockedApi = vi.mocked(UserSettingsApi);

describe("settingsSync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    if (typeof window.matchMedia !== "function") {
      Object.defineProperty(window, "matchMedia", {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: false,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      });
    }
    stopSettingsSync();
    resetSystemSettings({ skipSync: true });
    applyTheme("system", { skipSync: true });
    clearPinnedOrgIds({ skipSync: true });
  });

  afterEach(() => {
    stopSettingsSync();
    vi.useRealTimers();
  });

  it("applies remote settings without triggering a redundant write-back", async () => {
    mockedApi.get.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "dark",
        settings: {
          accentColor: "indigo",
          defaultPageSize: 50,
          dateFormat: "yyyy-MM-dd",
          timeFormat: "12h",
        },
        pinned_org_ids: [3, 7],
        version: 4,
        updated_at: "2026-12-25T17:00:00Z",
      },
    });

    startSettingsSyncForUser(101);
    await vi.runAllTimersAsync();

    expect(getSavedThemePreference()).toBe("dark");
    expect(getSystemSettings().accentColor).toBe("indigo");
    expect(getSystemSettings().defaultPageSize).toBe(50);
    expect(getSystemSettings().dateFormat).toBe("yyyy-MM-dd");
    expect(getSystemSettings().timeFormat).toBe("12h");
    expect([...loadPinnedOrgIds()]).toEqual([3, 7]);
    expect(mockedApi.update).not.toHaveBeenCalled();
  });

  it("migrates local customizations on first login when server has version 0", async () => {
    updateSystemSettings({ accentColor: "teal" }, { skipSync: true });
    applyTheme("dark", { skipSync: true });
    savePinnedOrgIds(new Set([9]), { skipSync: true });

    mockedApi.get.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "system",
        settings: {},
        pinned_org_ids: [],
        version: 0,
      },
    });
    mockedApi.update.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "dark",
        settings: { accentColor: "teal" },
        pinned_org_ids: [9],
        version: 1,
        updated_at: "2026-12-25T17:01:00Z",
      },
    });

    startSettingsSyncForUser(202);
    await vi.runAllTimersAsync();

    expect(mockedApi.update).toHaveBeenCalledTimes(1);
    expect(mockedApi.update).toHaveBeenCalledWith(
      expect.objectContaining({
        theme_mode: "dark",
        pinned_org_ids: [9],
      })
    );
  });

  it("does not leak previous user local settings to a different account with version 0", async () => {
    localStorage.setItem("hikarilab_settings_owner_id", "111");
    updateSystemSettings({ accentColor: "slate" }, { skipSync: true });
    applyTheme("dark", { skipSync: true });
    savePinnedOrgIds(new Set([42]), { skipSync: true });

    mockedApi.get.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "system",
        settings: {},
        pinned_org_ids: [],
        version: 0,
      },
    });

    startSettingsSyncForUser(222);
    await vi.runAllTimersAsync();

    expect(mockedApi.update).not.toHaveBeenCalled();
    expect(getSavedThemePreference()).toBe("system");
    expect(getSystemSettings()).toEqual(DEFAULT_SYSTEM_SETTINGS);
    expect(loadPinnedOrgIds().size).toBe(0);
  });

  it("debounces local setting mutations before pushing to server", async () => {
    mockedApi.get.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "system",
        settings: {},
        pinned_org_ids: [],
        version: 0,
      },
    });
    mockedApi.update.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "light",
        settings: { fontScale: "lg", tableDensity: "compact" },
        pinned_org_ids: [],
        version: 1,
      },
    });

    startSettingsSyncForUser(303);
    await pullUserSettingsFromServer(303);
    vi.clearAllMocks();

    updateSystemSettings({ fontScale: "lg" });
    updateSystemSettings({ tableDensity: "compact" });
    applyTheme("light");

    expect(mockedApi.update).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(700);

    expect(mockedApi.update).toHaveBeenCalledTimes(1);
    expect(mockedApi.update).toHaveBeenCalledWith(
      expect.objectContaining({
        theme_mode: "light",
        settings: expect.objectContaining({
          fontScale: "lg",
          tableDensity: "compact",
        }),
      })
    );
  });

  it("preserves pinned organizations when resetting synced settings", async () => {
    mockedApi.get.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "dark",
        settings: { accentColor: "teal" },
        pinned_org_ids: [8, 12],
        version: 2,
      },
    });
    mockedApi.update.mockResolvedValue({
      success: true,
      code: 200,
      message: "ok",
      data: {
        theme_mode: "system",
        settings: DEFAULT_SYSTEM_SETTINGS,
        pinned_org_ids: [8, 12],
        version: 3,
      },
    });

    startSettingsSyncForUser(404);
    await vi.runAllTimersAsync();
    vi.clearAllMocks();

    await resetSyncedUserSettings({ preservePinnedOrgs: true });

    expect(mockedApi.reset).not.toHaveBeenCalled();
    expect(mockedApi.update).toHaveBeenCalledWith({
      theme_mode: "system",
      settings: DEFAULT_SYSTEM_SETTINGS,
      pinned_org_ids: [8, 12],
    });
    expect(getSavedThemePreference()).toBe("system");
    expect(getSystemSettings()).toEqual(DEFAULT_SYSTEM_SETTINGS);
    expect([...loadPinnedOrgIds()]).toEqual([8, 12]);
  });
});
