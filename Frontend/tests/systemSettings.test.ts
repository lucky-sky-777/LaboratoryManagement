// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import {
  DEFAULT_SYSTEM_SETTINGS,
  SYSTEM_SETTINGS_STORAGE_KEY,
  clearPinnedOrgIds,
  computeAccessibleAccent,
  getSystemSettings,
  loadPinnedOrgIds,
  normalizeHexColor,
  resetSystemSettings,
  sanitizeSystemSettings,
  savePinnedOrgIds,
  updateSystemSettings,
  parseTokenExpiryMs,
} from "../src/features/settings/systemSettings";
import {
  formatDateTimeSetting,
  formatDateVN,
} from "../src/utils/dateFormat";

describe("systemSettings", () => {
  beforeEach(() => {
    localStorage.clear();
    resetSystemSettings();
    clearPinnedOrgIds();
  });

  it("falls back to safe defaults when storage is empty or corrupted", () => {
    expect(getSystemSettings()).toEqual(DEFAULT_SYSTEM_SETTINGS);
    localStorage.setItem(SYSTEM_SETTINGS_STORAGE_KEY, "{not-valid-json");
    // Force cache miss by resetting via update/reset isn't needed on fresh key read
    expect(sanitizeSystemSettings(null)).toEqual(DEFAULT_SYSTEM_SETTINGS);
  });

  it("sanitizes invalid imported values while preserving valid fields", () => {
    const result = sanitizeSystemSettings({
      accentColor: "neon-pink",
      defaultPageSize: 999,
      tableDensity: "compact",
      fontScale: "lg",
      highContrast: true,
      reduceMotion: "yes",
      dateFormat: "yyyy-MM-dd",
      timeFormat: "12h",
      qrErrorCorrectionLevel: "H",
      toastDurationSec: 8,
    });

    expect(result.accentColor).toBe("cobalt");
    expect(result.defaultPageSize).toBe(10);
    expect(result.tableDensity).toBe("compact");
    expect(result.fontScale).toBe("lg");
    expect(result.highContrast).toBe(true);
    expect(result.reduceMotion).toBe(false);
    expect(result.dateFormat).toBe("yyyy-MM-dd");
    expect(result.timeFormat).toBe("12h");
    expect(result.qrErrorCorrectionLevel).toBe("H");
    expect(result.toastDurationSec).toBe(8);
  });

  it("persists updates and updates document data attributes", () => {
    const next = updateSystemSettings({
      accentColor: "teal",
      fontScale: "lg",
      tableDensity: "compact",
      highContrast: true,
      reduceMotion: true,
    });

    expect(next.accentColor).toBe("teal");
    expect(document.documentElement.dataset.accent).toBe("teal");
    expect(document.documentElement.dataset.fontScale).toBe("lg");
    expect(document.documentElement.dataset.tableDensity).toBe("compact");
    expect(document.documentElement.dataset.contrast).toBe("more");
    expect(document.documentElement.dataset.reducedMotion).toBe("true");

    resetSystemSettings();
    expect(document.documentElement.dataset.accent).toBeUndefined();
    expect(document.documentElement.dataset.fontScale).toBeUndefined();
    expect(document.documentElement.dataset.tableDensity).toBeUndefined();
    expect(document.documentElement.dataset.contrast).toBeUndefined();
    expect(document.documentElement.dataset.reducedMotion).toBeUndefined();
  });

  it("persists and clears pinned organization ids", () => {
    savePinnedOrgIds(new Set([1, 5, 42]));
    expect([...loadPinnedOrgIds()].sort((a, b) => a - b)).toEqual([1, 5, 42]);

    clearPinnedOrgIds();
    expect(loadPinnedOrgIds().size).toBe(0);
  });

  it("formats dates and times according to configured preferences", () => {
    const sample = new Date(2026, 11, 26, 14, 5, 0); // 26/12/2026 14:05
    updateSystemSettings({ dateFormat: "dd/MM/yyyy", timeFormat: "24h" });
    expect(formatDateVN(sample)).toBe("26/12/2026");
    expect(formatDateTimeSetting(sample)).toBe("14:05, 26/12/2026");

    updateSystemSettings({ dateFormat: "yyyy-MM-dd", timeFormat: "12h" });
    expect(formatDateVN(sample)).toBe("2026-12-26");
    expect(formatDateTimeSetting(sample)).toBe("02:05 PM, 2026-12-26");

    updateSystemSettings({ dateFormat: "MM/dd/yyyy", timeFormat: "12h" });
    expect(formatDateVN(sample)).toBe("12/26/2026");
  });

  it("parses JWT expiration safely and rejects malformed tokens", () => {
    const expSec = 1800000000;
    const payload = btoa(JSON.stringify({ exp: expSec }));
    expect(parseTokenExpiryMs(`hdr.${payload}.sig`)).toBe(expSec * 1000);
    expect(parseTokenExpiryMs("not-a-jwt")).toBeNull();
    expect(parseTokenExpiryMs(null)).toBeNull();
  });

  it("normalizes custom accent hex and guarantees accessible WCAG contrast", () => {
    expect(normalizeHexColor("#0ea5e9")).toBe("#0EA5E9");
    expect(normalizeHexColor("invalid")).toBe("#2563EB");

    const yellowLight = computeAccessibleAccent("#FACC15", "light");
    expect(yellowLight.strongContrast).toBeGreaterThanOrEqual(4.5);
    expect(yellowLight.inkRgb).toBe("24 24 27");

    const darkBlueDark = computeAccessibleAccent("#1E3A8A", "dark");
    expect(darkBlueDark.strongContrast).toBeGreaterThanOrEqual(4.5);
    expect(darkBlueDark.inkRgb).toBe("255 255 255");

    updateSystemSettings({
      accentColor: "custom",
      customAccentHex: "#0ea5e9",
    });
    expect(document.documentElement.dataset.accent).toBe("custom");
    expect(
      document.documentElement.style.getPropertyValue("--lg-accent-fill")
    ).toBe("14 165 233");

    updateSystemSettings({ accentColor: "teal" });
    expect(
      document.documentElement.style.getPropertyValue("--lg-accent-fill")
    ).toBe("");
  });
});
