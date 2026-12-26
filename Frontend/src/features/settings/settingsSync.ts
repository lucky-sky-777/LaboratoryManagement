import { useSyncExternalStore } from "react";
import { applyTheme, getSavedThemePreference } from "../../hooks/useTheme";
import {
  DEFAULT_SYSTEM_SETTINGS,
  SETTINGS_LOCAL_MUTATION_EVENT,
  SETTINGS_REMOTE_APPLIED_EVENT,
  getSystemSettings,
  hasNonDefaultSystemSettings,
  loadPinnedOrgIds,
  savePinnedOrgIds,
  saveSystemSettings,
  sanitizeSystemSettings,
} from "./systemSettings";
import { UserSettingsApi, type UserSettingsResponse } from "./api/UserSettingsApi";

export type SettingsSyncState =
  | "idle"
  | "syncing"
  | "synced"
  | "error"
  | "offline";

export interface SettingsSyncStatus {
  state: SettingsSyncState;
  version: number;
  lastSyncedAt: string | null;
  error: string | null;
}

const OWNER_STORAGE_KEY = "hikarilab_settings_owner_id";
const SYNC_STATUS_EVENT = "hikarilab-settings-sync-status";
const PUSH_DEBOUNCE_MS = 600;
const FOCUS_PULL_COOLDOWN_MS = 30_000;

const INITIAL_STATUS: SettingsSyncStatus = {
  state: "idle",
  version: 0,
  lastSyncedAt: null,
  error: null,
};

let statusSnapshot: SettingsSyncStatus = INITIAL_STATUS;
let activeUserId: number | null = null;
let pushTimer: number | null = null;
let hasDirtyChanges = false;
let lastPullAtMs = 0;
let listenersAttached = false;
let activePullController: AbortController | null = null;

function setStatus(patch: Partial<SettingsSyncStatus>): void {
  statusSnapshot = { ...statusSnapshot, ...patch };
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SYNC_STATUS_EVENT));
  }
}

function getStatusSnapshot(): SettingsSyncStatus {
  return statusSnapshot;
}

function getServerStatusSnapshot(): SettingsSyncStatus {
  return INITIAL_STATUS;
}

function subscribeStatus(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(SYNC_STATUS_EVENT, callback);
  return () => window.removeEventListener(SYNC_STATUS_EVENT, callback);
}

export function useSettingsSyncStatus(): SettingsSyncStatus {
  return useSyncExternalStore(
    subscribeStatus,
    getStatusSnapshot,
    getServerStatusSnapshot
  );
}

function readLastOwnerId(): number | null {
  try {
    const raw = localStorage.getItem(OWNER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeLastOwnerId(userId: number | null): void {
  try {
    if (userId === null) {
      localStorage.removeItem(OWNER_STORAGE_KEY);
    } else {
      localStorage.setItem(OWNER_STORAGE_KEY, String(userId));
    }
  } catch {
    // Ignore storage errors
  }
}

function applyRemotePayload(data: UserSettingsResponse): void {
  const sanitizedSettings = sanitizeSystemSettings({
    ...DEFAULT_SYSTEM_SETTINGS,
    ...(data.settings ?? {}),
  });
  saveSystemSettings(sanitizedSettings, { skipSync: true });

  const remoteTheme =
    data.theme_mode === "light" ||
    data.theme_mode === "dark" ||
    data.theme_mode === "system"
      ? data.theme_mode
      : "system";
  applyTheme(remoteTheme, { skipSync: true });

  const pins = Array.isArray(data.pinned_org_ids)
    ? data.pinned_org_ids.filter(
        (id): id is number => typeof id === "number" && Number.isInteger(id) && id > 0
      )
    : [];
  savePinnedOrgIds(new Set(pins), { skipSync: true });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SETTINGS_REMOTE_APPLIED_EVENT));
  }
}

function buildCurrentPayload() {
  return {
    theme_mode: getSavedThemePreference(),
    settings: getSystemSettings(),
    pinned_org_ids: [...loadPinnedOrgIds()],
  };
}

function cancelPendingPush(): void {
  if (pushTimer !== null) {
    window.clearTimeout(pushTimer);
    pushTimer = null;
  }
}

function handleSyncError(err: unknown): void {
  const isOffline =
    typeof navigator !== "undefined" && navigator.onLine === false;
  if (isOffline) {
    setStatus({
      state: "offline",
      error: "Không có kết nối mạng. Thay đổi đã lưu cục bộ.",
    });
    return;
  }
  const msg =
    err instanceof Error && err.message
      ? err.message
      : "Không thể đồng bộ cài đặt lên máy chủ.";
  setStatus({ state: "error", error: msg });
}

export async function pushUserSettingsNow(): Promise<boolean> {
  if (activeUserId === null) return false;
  cancelPendingPush();

  const requestUserId = activeUserId;
  setStatus({ state: "syncing", error: null });
  try {
    const res = await UserSettingsApi.update(buildCurrentPayload());
    if (activeUserId !== requestUserId) return false;
    if (res.success && res.data) {
      hasDirtyChanges = false;
      writeLastOwnerId(requestUserId);
      setStatus({
        state: "synced",
        version: res.data.version ?? 1,
        lastSyncedAt: res.data.updated_at ?? new Date().toISOString(),
        error: null,
      });
      return true;
    }
    setStatus({
      state: "error",
      error: res.message || "Đồng bộ cài đặt thất bại.",
    });
    return false;
  } catch (err: unknown) {
    if (activeUserId !== requestUserId) return false;
    handleSyncError(err);
    return false;
  }
}

function schedulePush(): void {
  if (activeUserId === null || typeof window === "undefined") return;
  hasDirtyChanges = true;
  cancelPendingPush();
  setStatus({ state: "syncing", error: null });
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    void pushUserSettingsNow();
  }, PUSH_DEBOUNCE_MS);
}

export async function pullUserSettingsFromServer(
  userId: number,
  options?: { allowFirstTimeUpload?: boolean }
): Promise<boolean> {
  const { allowFirstTimeUpload = true } = options ?? {};

  activePullController?.abort();
  const controller = new AbortController();
  activePullController = controller;

  setStatus({ state: "syncing", error: null });
  try {
    const res = await UserSettingsApi.get(controller.signal);
    if (controller.signal.aborted || activeUserId !== userId) return false;

    lastPullAtMs = Date.now();
    if (!res.success || !res.data) {
      setStatus({
        state: "error",
        error: res.message || "Không thể tải cài đặt từ máy chủ.",
      });
      return false;
    }

    const remote = res.data;
    const remoteVersion = remote.version ?? 0;

    if (remoteVersion > 0) {
      hasDirtyChanges = false;
      applyRemotePayload(remote);
      writeLastOwnerId(userId);
      setStatus({
        state: "synced",
        version: remoteVersion,
        lastSyncedAt: remote.updated_at ?? new Date().toISOString(),
        error: null,
      });
      return true;
    }

    // Server has no saved settings yet (version === 0)
    const lastOwner = readLastOwnerId();
    const isSameOwnerOrFresh = lastOwner === null || lastOwner === userId;

    if (!isSameOwnerOrFresh) {
      // Different account signed in on a shared browser: avoid leaking previous user's preferences
      hasDirtyChanges = false;
      saveSystemSettings(DEFAULT_SYSTEM_SETTINGS, { skipSync: true });
      applyTheme("system", { skipSync: true });
      savePinnedOrgIds(new Set(), { skipSync: true });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(SETTINGS_REMOTE_APPLIED_EVENT));
      }
      writeLastOwnerId(userId);
      setStatus({
        state: "synced",
        version: 0,
        lastSyncedAt: new Date().toISOString(),
        error: null,
      });
      return true;
    }

    const localHasCustomizations =
      hasNonDefaultSystemSettings(getSystemSettings()) ||
      getSavedThemePreference() !== "system" ||
      loadPinnedOrgIds().size > 0;

    if (allowFirstTimeUpload && localHasCustomizations) {
      return await pushUserSettingsNow();
    }

    writeLastOwnerId(userId);
    setStatus({
      state: "synced",
      version: 0,
      lastSyncedAt: new Date().toISOString(),
      error: null,
    });
    return true;
  } catch (err: unknown) {
    if (controller.signal.aborted || activeUserId !== userId) return false;
    handleSyncError(err);
    return false;
  } finally {
    if (activePullController === controller) {
      activePullController = null;
    }
  }
}

export async function resetSyncedUserSettings(options?: {
  preservePinnedOrgs?: boolean;
}): Promise<boolean> {
  const preservePins = options?.preservePinnedOrgs ?? true;
  const keptPins = preservePins ? [...loadPinnedOrgIds()] : [];

  saveSystemSettings(DEFAULT_SYSTEM_SETTINGS, { skipSync: true });
  applyTheme("system", { skipSync: true });
  if (!preservePins) {
    savePinnedOrgIds(new Set(), { skipSync: true });
  }

  if (activeUserId === null) {
    hasDirtyChanges = false;
    return true;
  }

  cancelPendingPush();
  const requestUserId = activeUserId;
  setStatus({ state: "syncing", error: null });
  try {
    const res =
      keptPins.length > 0
        ? await UserSettingsApi.update({
            theme_mode: "system",
            settings: DEFAULT_SYSTEM_SETTINGS,
            pinned_org_ids: keptPins,
          })
        : await UserSettingsApi.reset();

    if (activeUserId !== requestUserId) return false;
    if (res.success && res.data) {
      hasDirtyChanges = false;
      setStatus({
        state: "synced",
        version: res.data.version ?? 0,
        lastSyncedAt: res.data.updated_at ?? new Date().toISOString(),
        error: null,
      });
      return true;
    }
    setStatus({
      state: "error",
      error: res.message || "Không thể đặt lại cài đặt trên máy chủ.",
    });
    return false;
  } catch (err: unknown) {
    if (activeUserId !== requestUserId) return false;
    hasDirtyChanges = true;
    handleSyncError(err);
    return false;
  }
}

export async function syncUserSettingsNow(): Promise<boolean> {
  if (activeUserId === null) return false;
  if (hasDirtyChanges) {
    return await pushUserSettingsNow();
  }
  return await pullUserSettingsFromServer(activeUserId);
}

function onLocalMutation(): void {
  schedulePush();
}

function onOnline(): void {
  if (activeUserId !== null && hasDirtyChanges) {
    void pushUserSettingsNow();
  }
}

function onWindowFocusOrVisible(): void {
  if (activeUserId === null) return;
  if (document.visibilityState === "hidden") return;
  if (hasDirtyChanges) {
    void pushUserSettingsNow();
    return;
  }
  if (Date.now() - lastPullAtMs >= FOCUS_PULL_COOLDOWN_MS) {
    void pullUserSettingsFromServer(activeUserId, {
      allowFirstTimeUpload: false,
    });
  }
}

function ensureGlobalListeners(): void {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;
  window.addEventListener(SETTINGS_LOCAL_MUTATION_EVENT, onLocalMutation);
  window.addEventListener("online", onOnline);
  window.addEventListener("focus", onWindowFocusOrVisible);
  document.addEventListener("visibilitychange", onWindowFocusOrVisible);
}

export function startSettingsSyncForUser(userId: number): void {
  ensureGlobalListeners();
  if (activeUserId === userId) return;
  cancelPendingPush();
  activeUserId = userId;
  hasDirtyChanges = false;
  lastPullAtMs = 0;
  void pullUserSettingsFromServer(userId);
}

export function stopSettingsSync(): void {
  cancelPendingPush();
  activePullController?.abort();
  activePullController = null;
  activeUserId = null;
  hasDirtyChanges = false;
  lastPullAtMs = 0;
  setStatus(INITIAL_STATUS);
}
