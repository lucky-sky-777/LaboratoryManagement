import { useSyncExternalStore } from "react";

export type AccentColor = "cobalt" | "teal" | "indigo" | "slate" | "custom";
export type FontScale = "sm" | "md" | "lg";
export type TableDensity = "compact" | "default" | "comfy";
export type PageSizeOption = 10 | 20 | 50;
export type DefaultOrgSort = "name" | "members" | "joined_at";
export type DefaultOrgFilter = "all" | "managed" | "joined";
export type DefaultWorkflowScope = "AUTO" | "MINE";
export type DefaultLandingRoute =
  | "/"
  | "/borrows"
  | "/bookings"
  | "/requests"
  | "/invites";
export type DateFormatOption = "dd/MM/yyyy" | "MM/dd/yyyy" | "yyyy-MM-dd";
export type TimeFormatOption = "24h" | "12h";
export type StartOffsetMinutes = 15 | 30 | 60;
export type BookingDurationHours = 1 | 2 | 4 | 8;
export type BorrowDurationHours = 2 | 4 | 24 | 72 | 168;
export type QrScanModeOption = "camera" | "image" | "manual";
export type QrErrorCorrectionOption = "M" | "Q" | "H";
export type ToastDurationSec = 0 | 3 | 5 | 8;
export type NotifPollIntervalSec = 0 | 15 | 30 | 60 | 120;
export type DataRefreshIntervalSec = 0 | 30 | 60 | 120 | 300;

export interface SystemSettings {
  // Appearance & Accessibility
  accentColor: AccentColor;
  customAccentHex: string;
  fontScale: FontScale;
  tableDensity: TableDensity;
  highContrast: boolean;
  reduceMotion: boolean;
  compactCards: boolean;
  sidebarDefaultOpen: boolean;

  // Navigation, Lists & Localization
  defaultLandingRoute: DefaultLandingRoute;
  showPendingBadges: boolean;
  showNavCounts: boolean;
  enableCommandPaletteShortcut: boolean;
  defaultPageSize: PageSizeOption;
  defaultOrgSort: DefaultOrgSort;
  defaultOrgFilter: DefaultOrgFilter;
  defaultWorkflowScope: DefaultWorkflowScope;
  dateFormat: DateFormatOption;
  timeFormat: TimeFormatOption;

  // Workflow & QR
  defaultStartOffsetMinutes: StartOffsetMinutes;
  defaultBookingDurationHours: BookingDurationHours;
  defaultBorrowDurationHours: BorrowDurationHours;
  confirmBeforeCancel: boolean;
  defaultQrScanMode: QrScanModeOption;
  qrErrorCorrectionLevel: QrErrorCorrectionOption;
  qrStickerShowUuid: boolean;
  qrScanFeedback: boolean;

  // Notifications & Sync
  toastDurationSec: ToastDurationSec;
  notifUnreadOnlyDefault: boolean;
  notifPollIntervalSec: NotifPollIntervalSec;
  dataRefreshIntervalSec: DataRefreshIntervalSec;
  pausePollingWhenHidden: boolean;
  browserNotificationsEnabled: boolean;
}

export const SYSTEM_SETTINGS_STORAGE_KEY = "hikarilab_ui_settings";
export const PINNED_ORGS_STORAGE_KEY = "hikarilab_pinned_orgs";
export const SETTINGS_CHANGE_EVENT = "hikarilab-settings-change";
export const SETTINGS_LOCAL_MUTATION_EVENT = "hikarilab-settings-local-mutation";
export const SETTINGS_REMOTE_APPLIED_EVENT = "hikarilab-settings-remote-applied";
const PINNED_ORGS_CHANGE_EVENT = "hikarilab-pinned-orgs-change";

function emitLocalMutation(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SETTINGS_LOCAL_MUTATION_EVENT));
  }
}

export const DEFAULT_CUSTOM_ACCENT_HEX = "#2563EB";

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  accentColor: "cobalt",
  customAccentHex: DEFAULT_CUSTOM_ACCENT_HEX,
  fontScale: "md",
  tableDensity: "default",
  highContrast: false,
  reduceMotion: false,
  compactCards: false,
  sidebarDefaultOpen: true,

  defaultLandingRoute: "/",
  showPendingBadges: true,
  showNavCounts: true,
  enableCommandPaletteShortcut: true,
  defaultPageSize: 10,
  defaultOrgSort: "name",
  defaultOrgFilter: "all",
  defaultWorkflowScope: "AUTO",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "24h",

  defaultStartOffsetMinutes: 15,
  defaultBookingDurationHours: 2,
  defaultBorrowDurationHours: 24,
  confirmBeforeCancel: true,
  defaultQrScanMode: "camera",
  qrErrorCorrectionLevel: "M",
  qrStickerShowUuid: true,
  qrScanFeedback: true,

  toastDurationSec: 5,
  notifUnreadOnlyDefault: false,
  notifPollIntervalSec: 30,
  dataRefreshIntervalSec: 60,
  pausePollingWhenHidden: true,
  browserNotificationsEnabled: false,
};

function oneOf<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function normalizeHexColor(
  value: unknown,
  fallback = DEFAULT_CUSTOM_ACCENT_HEX
): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (HEX_COLOR_RE.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim());
}

function hexToRgb(hex: string): [number, number, number] {
  const safe = normalizeHexColor(hex);
  return [
    parseInt(safe.slice(1, 3), 16),
    parseInt(safe.slice(3, 5), 16),
    parseInt(safe.slice(5, 7), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
      break;
  }
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const linear = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function getContrastRatio(
  a: [number, number, number],
  b: [number, number, number]
): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface DerivedAccentPalette {
  accentRgb: string;
  strongRgb: string;
  fillRgb: string;
  inkRgb: string;
  strongContrast: number;
  fillContrast: number;
}

/**
 * Derives WCAG AA-compliant RGB triplet tokens for any user-selected accent hex.
 */
export function computeAccessibleAccent(
  hex: string,
  theme: "light" | "dark"
): DerivedAccentPalette {
  const baseRgb = hexToRgb(hex);
  const [h, s, baseL] = rgbToHsl(baseRgb[0], baseRgb[1], baseRgb[2]);

  const surfaceRgb: [number, number, number] =
    theme === "dark" ? [17, 17, 19] : [255, 255, 255];

  let strongRgb = baseRgb;
  if (getContrastRatio(strongRgb, surfaceRgb) < 4.5) {
    let l = baseL;
    for (let i = 0; i < 40; i += 1) {
      l = theme === "dark" ? Math.min(0.96, l + 0.025) : Math.max(0.08, l - 0.025);
      strongRgb = hslToRgb(h, s, l);
      if (getContrastRatio(strongRgb, surfaceRgb) >= 4.5) break;
    }
  }

  const whiteRgb: [number, number, number] = [255, 255, 255];
  const darkInkRgb: [number, number, number] = [24, 24, 27];
  const whiteContrast = getContrastRatio(baseRgb, whiteRgb);
  const darkContrast = getContrastRatio(baseRgb, darkInkRgb);
  const useDarkInk = darkContrast > whiteContrast;
  const inkRgb = useDarkInk ? darkInkRgb : whiteRgb;
  const fillRgb = baseRgb;
  const fillContrast = Math.max(whiteContrast, darkContrast);

  // Subtle base tint accent uses strong on extreme low-contrast picks so dots/borders stay visible
  const accentRgb =
    getContrastRatio(baseRgb, surfaceRgb) >= 2.2 ? baseRgb : strongRgb;

  const toTriplet = (rgb: [number, number, number]) =>
    `${rgb[0]} ${rgb[1]} ${rgb[2]}`;

  return {
    accentRgb: toTriplet(accentRgb),
    strongRgb: toTriplet(strongRgb),
    fillRgb: toTriplet(fillRgb),
    inkRgb: toTriplet(inkRgb),
    strongContrast: getContrastRatio(strongRgb, surfaceRgb),
    fillContrast,
  };
}

export function getRgbHexPreview(triplet: string): string {
  const parts = triplet.split(/\s+/).map(Number);
  return rgbToHex(parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0);
}

export function sanitizeSystemSettings(raw: unknown): SystemSettings {
  const input =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_SYSTEM_SETTINGS;

  return {
    accentColor: oneOf(
      input.accentColor,
      ["cobalt", "teal", "indigo", "slate", "custom"] as const,
      d.accentColor
    ),
    customAccentHex: normalizeHexColor(
      input.customAccentHex,
      d.customAccentHex
    ),
    fontScale: oneOf(input.fontScale, ["sm", "md", "lg"] as const, d.fontScale),
    tableDensity: oneOf(
      input.tableDensity,
      ["compact", "default", "comfy"] as const,
      d.tableDensity
    ),
    highContrast: asBool(input.highContrast, d.highContrast),
    reduceMotion: asBool(input.reduceMotion, d.reduceMotion),
    compactCards: asBool(input.compactCards, d.compactCards),
    sidebarDefaultOpen: asBool(input.sidebarDefaultOpen, d.sidebarDefaultOpen),

    defaultLandingRoute: oneOf(
      input.defaultLandingRoute,
      ["/", "/borrows", "/bookings", "/requests", "/invites"] as const,
      d.defaultLandingRoute
    ),
    showPendingBadges: asBool(input.showPendingBadges, d.showPendingBadges),
    showNavCounts: asBool(input.showNavCounts, d.showNavCounts),
    enableCommandPaletteShortcut: asBool(
      input.enableCommandPaletteShortcut,
      d.enableCommandPaletteShortcut
    ),
    defaultPageSize: oneOf(
      input.defaultPageSize,
      [10, 20, 50] as const,
      d.defaultPageSize
    ),
    defaultOrgSort: oneOf(
      input.defaultOrgSort,
      ["name", "members", "joined_at"] as const,
      d.defaultOrgSort
    ),
    defaultOrgFilter: oneOf(
      input.defaultOrgFilter,
      ["all", "managed", "joined"] as const,
      d.defaultOrgFilter
    ),
    defaultWorkflowScope: oneOf(
      input.defaultWorkflowScope,
      ["AUTO", "MINE"] as const,
      d.defaultWorkflowScope
    ),
    dateFormat: oneOf(
      input.dateFormat,
      ["dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"] as const,
      d.dateFormat
    ),
    timeFormat: oneOf(
      input.timeFormat,
      ["24h", "12h"] as const,
      d.timeFormat
    ),

    defaultStartOffsetMinutes: oneOf(
      input.defaultStartOffsetMinutes,
      [15, 30, 60] as const,
      d.defaultStartOffsetMinutes
    ),
    defaultBookingDurationHours: oneOf(
      input.defaultBookingDurationHours,
      [1, 2, 4, 8] as const,
      d.defaultBookingDurationHours
    ),
    defaultBorrowDurationHours: oneOf(
      input.defaultBorrowDurationHours,
      [2, 4, 24, 72, 168] as const,
      d.defaultBorrowDurationHours
    ),
    confirmBeforeCancel: asBool(
      input.confirmBeforeCancel,
      d.confirmBeforeCancel
    ),
    defaultQrScanMode: oneOf(
      input.defaultQrScanMode,
      ["camera", "image", "manual"] as const,
      d.defaultQrScanMode
    ),
    qrErrorCorrectionLevel: oneOf(
      input.qrErrorCorrectionLevel,
      ["M", "Q", "H"] as const,
      d.qrErrorCorrectionLevel
    ),
    qrStickerShowUuid: asBool(input.qrStickerShowUuid, d.qrStickerShowUuid),
    qrScanFeedback: asBool(input.qrScanFeedback, d.qrScanFeedback),

    toastDurationSec: oneOf(
      input.toastDurationSec,
      [0, 3, 5, 8] as const,
      d.toastDurationSec
    ),
    notifUnreadOnlyDefault: asBool(
      input.notifUnreadOnlyDefault,
      d.notifUnreadOnlyDefault
    ),
    notifPollIntervalSec: oneOf(
      input.notifPollIntervalSec,
      [0, 15, 30, 60, 120] as const,
      d.notifPollIntervalSec
    ),
    dataRefreshIntervalSec: oneOf(
      input.dataRefreshIntervalSec,
      [0, 30, 60, 120, 300] as const,
      d.dataRefreshIntervalSec
    ),
    pausePollingWhenHidden: asBool(
      input.pausePollingWhenHidden,
      d.pausePollingWhenHidden
    ),
    browserNotificationsEnabled: asBool(
      input.browserNotificationsEnabled,
      d.browserNotificationsEnabled
    ),
  };
}

let cachedRaw: string | null | undefined;
let cachedSnapshot: SystemSettings = DEFAULT_SYSTEM_SETTINGS;

function readFromStorage(): SystemSettings {
  if (typeof window === "undefined") {
    return DEFAULT_SYSTEM_SETTINGS;
  }
  try {
    const raw = localStorage.getItem(SYSTEM_SETTINGS_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_SYSTEM_SETTINGS;
      return cachedSnapshot;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedSnapshot = sanitizeSystemSettings(parsed);
    return cachedSnapshot;
  } catch {
    cachedRaw = null;
    cachedSnapshot = DEFAULT_SYSTEM_SETTINGS;
    return cachedSnapshot;
  }
}

export function getSystemSettings(): SystemSettings {
  return readFromStorage();
}

export function applyAppearanceSettings(settings: SystemSettings): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (settings.accentColor === "cobalt") {
    delete root.dataset.accent;
  } else {
    root.dataset.accent = settings.accentColor;
  }

  if (settings.accentColor === "custom") {
    const resolvedTheme = root.dataset.theme === "dark" ? "dark" : "light";
    const derived = computeAccessibleAccent(
      settings.customAccentHex,
      resolvedTheme
    );
    root.style.setProperty("--lg-accent", derived.accentRgb);
    root.style.setProperty("--lg-accent-strong", derived.strongRgb);
    root.style.setProperty("--lg-accent-fill", derived.fillRgb);
    root.style.setProperty("--lg-accent-ink", derived.inkRgb);
  } else {
    root.style.removeProperty("--lg-accent");
    root.style.removeProperty("--lg-accent-strong");
    root.style.removeProperty("--lg-accent-fill");
    root.style.removeProperty("--lg-accent-ink");
  }

  if (settings.highContrast) {
    root.dataset.contrast = "more";
  } else {
    delete root.dataset.contrast;
  }

  if (settings.reduceMotion) {
    root.dataset.reducedMotion = "true";
  } else {
    delete root.dataset.reducedMotion;
  }

  if (settings.fontScale === "md") {
    delete root.dataset.fontScale;
  } else {
    root.dataset.fontScale = settings.fontScale;
  }

  if (settings.tableDensity === "default") {
    delete root.dataset.tableDensity;
  } else {
    root.dataset.tableDensity = settings.tableDensity;
  }
}

export function saveSystemSettings(
  next: SystemSettings,
  options?: { skipSync?: boolean }
): SystemSettings {
  const sanitized = sanitizeSystemSettings(next);
  const serialized = JSON.stringify(sanitized);
  cachedRaw = serialized;
  cachedSnapshot = sanitized;
  try {
    localStorage.setItem(SYSTEM_SETTINGS_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  applyAppearanceSettings(sanitized);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SETTINGS_CHANGE_EVENT));
    if (!options?.skipSync) {
      emitLocalMutation();
    }
  }
  return sanitized;
}

export function updateSystemSettings(
  patch: Partial<SystemSettings>,
  options?: { skipSync?: boolean }
): SystemSettings {
  const current = readFromStorage();
  return saveSystemSettings({ ...current, ...patch }, options);
}

export function resetSystemSettings(options?: {
  skipSync?: boolean;
}): SystemSettings {
  return saveSystemSettings(DEFAULT_SYSTEM_SETTINGS, options);
}

export function hasNonDefaultSystemSettings(settings: SystemSettings): boolean {
  const keys = Object.keys(DEFAULT_SYSTEM_SETTINGS) as Array<
    keyof SystemSettings
  >;
  return keys.some((key) => settings[key] !== DEFAULT_SYSTEM_SETTINGS[key]);
}

function subscribeSettings(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === SYSTEM_SETTINGS_STORAGE_KEY || e.key === null) {
      cachedRaw = undefined;
      applyAppearanceSettings(readFromStorage());
      callback();
    }
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(SETTINGS_CHANGE_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SETTINGS_CHANGE_EVENT, onCustom);
  };
}

function getServerSnapshot(): SystemSettings {
  return DEFAULT_SYSTEM_SETTINGS;
}

export function useSystemSettings() {
  const settings = useSyncExternalStore(
    subscribeSettings,
    readFromStorage,
    getServerSnapshot
  );

  return {
    settings,
    updateSettings: updateSystemSettings,
    replaceSettings: saveSystemSettings,
    resetSettings: resetSystemSettings,
  };
}

// ================= Pinned Organizations Persistence =================

export function loadPinnedOrgIds(): Set<number> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(PINNED_ORGS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const valid = parsed.filter(
      (id): id is number =>
        typeof id === "number" && Number.isInteger(id) && id > 0
    );
    return new Set(valid);
  } catch {
    return new Set();
  }
}

export function savePinnedOrgIds(
  ids: Set<number>,
  options?: { skipSync?: boolean }
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PINNED_ORGS_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(PINNED_ORGS_CHANGE_EVENT));
  if (!options?.skipSync) {
    emitLocalMutation();
  }
}

export function clearPinnedOrgIds(options?: { skipSync?: boolean }): void {
  savePinnedOrgIds(new Set(), options);
}

export function subscribePinnedOrgIds(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === PINNED_ORGS_STORAGE_KEY || e.key === null) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(PINNED_ORGS_CHANGE_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PINNED_ORGS_CHANGE_EVENT, onCustom);
  };
}

// ================= Feedback Helper (QR Scan Beep & Vibration) =================

export function triggerQrScanFeedback(): void {
  if (typeof window === "undefined") return;
  if (!getSystemSettings().qrScanFeedback) return;

  try {
    navigator.vibrate?.(60);
  } catch {
    // Ignore unsupported vibration API
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Ignore autoplay/audio restrictions
  }
}

// ================= Safe JWT Expiry Parser (for session readout) =================

export function parseTokenExpiryMs(token: string | null): number | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}
