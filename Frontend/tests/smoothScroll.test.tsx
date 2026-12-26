// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SmoothScroll, useLenis } from "../src/components/lg/SmoothScroll";

const lenisMock = vi.hoisted(() => {
  const instances: Array<{
    options: Record<string, unknown>;
    stop: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    scrollTo: ReturnType<typeof vi.fn>;
    resize: ReturnType<typeof vi.fn>;
  }> = [];

  class MockLenis {
    options: Record<string, unknown>;
    stop = vi.fn();
    start = vi.fn();
    destroy = vi.fn();
    reset = vi.fn();
    scrollTo = vi.fn();
    resize = vi.fn();

    constructor(options: Record<string, unknown>) {
      this.options = options;
      instances.push(this);
    }
  }

  return { instances, MockLenis };
});

vi.mock("lenis", () => ({
  default: lenisMock.MockLenis,
}));

vi.mock("lenis/dist/lenis.css", () => ({}));

type MediaListener = (e: MediaQueryListEvent) => void;

function installMatchMedia(initial: { fine: boolean; reduce: boolean }) {
  const state = { ...initial };
  const listeners = {
    fine: new Set<MediaListener>(),
    reduce: new Set<MediaListener>(),
  };

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => {
      const key = query.includes("prefers-reduced-motion") ? "reduce" : "fine";
      return {
        get matches() {
          return state[key];
        },
        media: query,
        onchange: null,
        addEventListener: (_event: string, cb: MediaListener) => {
          listeners[key].add(cb);
        },
        removeEventListener: (_event: string, cb: MediaListener) => {
          listeners[key].delete(cb);
        },
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as unknown as MediaQueryList;
    }),
  });

  return {
    setFine(next: boolean) {
      state.fine = next;
      const ev = { matches: next } as MediaQueryListEvent;
      listeners.fine.forEach((cb) => cb(ev));
    },
    setReduce(next: boolean) {
      state.reduce = next;
      const ev = { matches: next } as MediaQueryListEvent;
      listeners.reduce.forEach((cb) => cb(ev));
    },
  };
}

function StatusProbe() {
  const lenis = useLenis();
  return <span data-testid="lenis-status">{lenis ? "active" : "inactive"}</span>;
}

describe("SmoothScroll", () => {
  beforeEach(() => {
    lenisMock.instances.length = 0;
    document.body.style.overflow = "";
    document.body.removeAttribute("data-scroll-locked");
    document.documentElement.style.overflow = "";
    delete document.documentElement.dataset.lgLocked;
    delete document.documentElement.dataset.dsLocked;
    delete document.documentElement.dataset.reducedMotion;
  });

  afterEach(() => {
    cleanup();
  });

  it("initializes Lenis with Apple-like inertial options on fine-pointer desktops", () => {
    installMatchMedia({ fine: true, reduce: false });

    render(
      <SmoothScroll>
        <StatusProbe />
      </SmoothScroll>
    );

    expect(screen.getByTestId("lenis-status").textContent).toBe("active");
    expect(lenisMock.instances).toHaveLength(1);
    expect(lenisMock.instances[0].options).toMatchObject({
      autoRaf: true,
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
    });
    expect(lenisMock.instances[0].start).toHaveBeenCalledTimes(1);
  });

  it("stays disabled on touch devices or when system reduced motion is enabled", () => {
    installMatchMedia({ fine: false, reduce: false });
    const { unmount } = render(
      <SmoothScroll>
        <StatusProbe />
      </SmoothScroll>
    );
    expect(screen.getByTestId("lenis-status").textContent).toBe("inactive");
    expect(lenisMock.instances).toHaveLength(0);
    unmount();

    installMatchMedia({ fine: true, reduce: true });
    render(
      <SmoothScroll>
        <StatusProbe />
      </SmoothScroll>
    );
    expect(screen.getByTestId("lenis-status").textContent).toBe("inactive");
    expect(lenisMock.instances).toHaveLength(0);
  });

  it("reacts to in-app data-reduced-motion toggle and system media query changes", async () => {
    const media = installMatchMedia({ fine: true, reduce: false });

    render(
      <SmoothScroll>
        <StatusProbe />
      </SmoothScroll>
    );
    expect(screen.getByTestId("lenis-status").textContent).toBe("active");

    await act(async () => {
      document.documentElement.dataset.reducedMotion = "true";
      await Promise.resolve();
    });
    expect(lenisMock.instances[0].destroy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("lenis-status").textContent).toBe("inactive");

    await act(async () => {
      delete document.documentElement.dataset.reducedMotion;
      await Promise.resolve();
    });
    expect(lenisMock.instances).toHaveLength(2);
    expect(screen.getByTestId("lenis-status").textContent).toBe("active");

    await act(async () => {
      media.setReduce(true);
    });
    expect(lenisMock.instances[1].destroy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("lenis-status").textContent).toBe("inactive");
  });

  it("pauses and resumes Lenis when modals, drawers, or nav sheets lock scroll", async () => {
    installMatchMedia({ fine: true, reduce: false });

    render(
      <SmoothScroll>
        <StatusProbe />
      </SmoothScroll>
    );

    const instance = lenisMock.instances[0];
    instance.stop.mockClear();
    instance.start.mockClear();

    await act(async () => {
      document.body.style.overflow = "hidden";
      await Promise.resolve();
    });
    expect(instance.stop).toHaveBeenCalledTimes(1);

    await act(async () => {
      document.body.style.overflow = "";
      await Promise.resolve();
    });
    expect(instance.start).toHaveBeenCalledTimes(1);

    instance.stop.mockClear();
    instance.start.mockClear();

    await act(async () => {
      document.documentElement.dataset.dsLocked = "true";
      await Promise.resolve();
    });
    expect(instance.stop).toHaveBeenCalledTimes(1);

    await act(async () => {
      delete document.documentElement.dataset.dsLocked;
      await Promise.resolve();
    });
    expect(instance.start).toHaveBeenCalledTimes(1);
  });
});
