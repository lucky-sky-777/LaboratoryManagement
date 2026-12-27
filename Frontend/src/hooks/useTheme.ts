import { useCallback, useEffect, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import {
  applyAppearanceSettings,
  getSystemSettings,
} from "../features/settings/systemSettings";

export type ThemeMode = "light" | "dark";
export type ThemePreference = ThemeMode | "system";

interface ViewTransitionLike {
  finished: Promise<void>;
}

type StartViewTransitionFn = (
  updateCallback: () => void
) => ViewTransitionLike;

type DocumentWithViewTransition = Document & {
  startViewTransition?: StartViewTransitionFn;
};

let activeTransitionId = 0;

const STORAGE_KEY = "lg-theme";
const THEME_CHANGE_EVENT = "lg-theme-change";
const SETTINGS_LOCAL_MUTATION_EVENT = "hikarilab-settings-local-mutation";

function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getPreferenceSnapshot(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light" || saved === "system") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "system";
}

function resolveTheme(preference: ThemePreference): ThemeMode {
  return preference === "system" ? getSystemTheme() : preference;
}

function getSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  const pref = getPreferenceSnapshot();
  if (pref === "dark" || pref === "light") return pref;
  const attr = document.documentElement.dataset.theme;
  if (attr === "dark" || attr === "light") {
    return getSystemTheme();
  }
  return getSystemTheme();
}

function getServerSnapshot(): ThemeMode {
  return "light";
}

function getServerPreferenceSnapshot(): ThemePreference {
  return "system";
}

function applyResolvedDomTheme(resolved: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", resolved === "dark" ? "#09090B" : "#FAFAFA");
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      applyResolvedDomTheme(resolveTheme(getPreferenceSnapshot()));
      callback();
    }
  };
  const onCustom = () => callback();
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onMediaChange = () => {
    if (getPreferenceSnapshot() === "system") {
      applyResolvedDomTheme(getSystemTheme());
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, onCustom);
  mq.addEventListener("change", onMediaChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, onCustom);
    mq.removeEventListener("change", onMediaChange);
  };
}

function shouldAnimateThemeTransition(
  prevResolved: ThemeMode,
  nextResolved: ThemeMode
): boolean {
  if (prevResolved === nextResolved) return false;
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }
  if (document.documentElement.dataset.reducedMotion === "true") {
    return false;
  }
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  const doc = document as DocumentWithViewTransition;
  return typeof doc.startViewTransition === "function";
}

export function applyTheme(
  theme: ThemePreference,
  options?: { skipSync?: boolean; animate?: boolean }
): void {
  const doc =
    typeof document !== "undefined"
      ? (document as DocumentWithViewTransition)
      : null;
  const currentDomTheme = doc?.documentElement.dataset.theme;
  const prevResolved: ThemeMode =
    currentDomTheme === "dark" || currentDomTheme === "light"
      ? currentDomTheme
      : resolveTheme(getPreferenceSnapshot());
  const nextResolved = resolveTheme(theme);

  const commit = () => {
    applyResolvedDomTheme(nextResolved);
    applyAppearanceSettings(getSystemSettings());
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
      if (!options?.skipSync) {
        window.dispatchEvent(new Event(SETTINGS_LOCAL_MUTATION_EVENT));
      }
    }
  };

  if (
    options?.animate &&
    doc &&
    shouldAnimateThemeTransition(prevResolved, nextResolved)
  ) {
    const transitionId = ++activeTransitionId;
    doc.documentElement.dataset.themeTransition =
      nextResolved === "dark" ? "to-dark" : "to-light";

    const transition = doc.startViewTransition!(() => {
      flushSync(commit);
    });

    void transition.finished
      .catch(() => {
        // Ignore aborted transitions caused by rapid toggling
      })
      .finally(() => {
        if (activeTransitionId === transitionId) {
          delete doc.documentElement.dataset.themeTransition;
        }
      });
    return;
  }

  commit();
}

export function getSavedThemePreference(): ThemePreference {
  return getPreferenceSnapshot();
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const preference = useSyncExternalStore(
    subscribe,
    getPreferenceSnapshot,
    getServerPreferenceSnapshot
  );

  useEffect(() => {
    applyResolvedDomTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemePreference) => {
    applyTheme(next, { animate: true });
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === "dark" ? "light" : "dark", { animate: true });
  }, [theme]);

  return {
    theme,
    preference,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
}
