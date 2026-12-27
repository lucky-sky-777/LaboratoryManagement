// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyTheme } from "../src/hooks/useTheme";

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

function installMatchMedia(reducedMotion = false) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches:
        reducedMotion && query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function createDeferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("Theme directional curtain transition", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.dataset.theme = "light";
    delete document.documentElement.dataset.themeTransition;
    delete document.documentElement.dataset.reducedMotion;
    installMatchMedia(false);
  });

  afterEach(() => {
    delete (document as DocumentWithVT).startViewTransition;
    delete document.documentElement.dataset.themeTransition;
    delete document.documentElement.dataset.reducedMotion;
  });

  it("wipes left-to-right (to-dark) when switching from light to dark and clears attribute on finish", async () => {
    const deferred = createDeferred();
    let seenThemeInCb: string | undefined;
    let seenTransitionInCb: string | undefined;

    const mockVT = vi.fn((cb: () => void) => {
      seenTransitionInCb = document.documentElement.dataset.themeTransition;
      cb();
      seenThemeInCb = document.documentElement.dataset.theme;
      return { finished: deferred.promise };
    });
    (document as DocumentWithVT).startViewTransition = mockVT;

    applyTheme("dark", { animate: true });

    expect(mockVT).toHaveBeenCalledTimes(1);
    expect(seenTransitionInCb).toBe("to-dark");
    expect(seenThemeInCb).toBe("dark");
    expect(document.documentElement.dataset.themeTransition).toBe("to-dark");

    deferred.resolve();
    await deferred.promise;
    await Promise.resolve();
    await Promise.resolve();

    expect(document.documentElement.dataset.themeTransition).toBeUndefined();
  });

  it("wipes right-to-left (to-light) when switching from dark to light", async () => {
    document.documentElement.dataset.theme = "dark";
    const deferred = createDeferred();

    const mockVT = vi.fn((cb: () => void) => {
      cb();
      return { finished: deferred.promise };
    });
    (document as DocumentWithVT).startViewTransition = mockVT;

    applyTheme("light", { animate: true });

    expect(mockVT).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.themeTransition).toBe("to-light");
    expect(document.documentElement.dataset.theme).toBe("light");

    deferred.resolve();
    await deferred.promise;
    await Promise.resolve();
    await Promise.resolve();

    expect(document.documentElement.dataset.themeTransition).toBeUndefined();
  });

  it("keeps data-theme-transition active during rapid double toggles until the latest finishes", async () => {
    const first = createDeferred();
    const second = createDeferred();
    let callCount = 0;

    const mockVT = vi.fn((cb: () => void) => {
      callCount += 1;
      cb();
      return { finished: callCount === 1 ? first.promise : second.promise };
    });
    (document as DocumentWithVT).startViewTransition = mockVT;

    applyTheme("dark", { animate: true });
    expect(document.documentElement.dataset.themeTransition).toBe("to-dark");

    applyTheme("light", { animate: true });
    expect(document.documentElement.dataset.themeTransition).toBe("to-light");

    first.reject(new Error("aborted"));
    await first.promise.catch(() => {});
    await Promise.resolve();
    await Promise.resolve();

    expect(document.documentElement.dataset.themeTransition).toBe("to-light");

    second.resolve();
    await second.promise;
    await Promise.resolve();
    await Promise.resolve();

    expect(document.documentElement.dataset.themeTransition).toBeUndefined();
  });

  it("skips view transition for reduced motion, non-animated updates, or unchanged theme", () => {
    const mockVT = vi.fn((cb: () => void) => {
      cb();
      return { finished: Promise.resolve() };
    });
    (document as DocumentWithVT).startViewTransition = mockVT;

    // Without animate flag (e.g. background sync)
    applyTheme("dark");
    expect(mockVT).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("dark");

    // Unchanged theme
    applyTheme("dark", { animate: true });
    expect(mockVT).not.toHaveBeenCalled();

    // App reduced-motion setting
    document.documentElement.dataset.reducedMotion = "true";
    applyTheme("light", { animate: true });
    expect(mockVT).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("light");

    // OS prefers-reduced-motion
    delete document.documentElement.dataset.reducedMotion;
    installMatchMedia(true);
    applyTheme("dark", { animate: true });
    expect(mockVT).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
