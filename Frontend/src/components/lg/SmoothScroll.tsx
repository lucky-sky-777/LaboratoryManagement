import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const LenisContext = createContext<Lenis | null>(null);

/** Access the Lenis instance (null on touch devices / reduced motion / SSR). */
export const useLenis = () => useContext(LenisContext);

/** Check whether any modal, drawer, sheet, or Radix overlay currently locks page scroll. */
function isScrollLocked() {
  return (
    document.body.hasAttribute("data-scroll-locked") ||
    document.documentElement.dataset.lgLocked === "true" ||
    document.documentElement.dataset.dsLocked === "true" ||
    document.body.style.overflow === "hidden" ||
    document.documentElement.style.overflow === "hidden"
  );
}

/**
 * Apple-style inertial smooth scrolling: desktop with a fine pointer only.
 * Touch devices keep native iOS/Android momentum. Disabled for system or in-app
 * reduced motion (`data-reduced-motion="true"`).
 * Pauses automatically while a dialog, drawer, sheet, or nav menu locks scroll.
 * Mount once at the app root, around the router outlet.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const fineMql = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let instance: Lenis | null = null;

    const syncLock = () => {
      if (!instance) return;
      if (isScrollLocked()) instance.stop();
      else instance.start();
    };

    const destroyInstance = () => {
      if (!instance) return;
      instance.destroy();
      instance = null;
      setLenis(null);
    };

    const syncEnabled = () => {
      const appReduced = document.documentElement.dataset.reducedMotion === "true";
      const shouldEnable = fineMql.matches && !reduceMql.matches && !appReduced;

      if (!shouldEnable) {
        destroyInstance();
        return;
      }

      if (!instance) {
        // in-page anchors are handled by <SmartLink> (Lenis respects scroll-padding-top for the nav offset)
        instance = new Lenis({
          autoRaf: true,
          lerp: 0.085,
          smoothWheel: true,
          syncTouch: false,
          allowNestedScroll: true,
          stopInertiaOnNavigate: true,
          respectReducedMotion: true,
        });
        setLenis(instance);
      }

      syncLock();
    };

    syncEnabled();

    // Sync with scroll locks (Modal/Drawer body overflow, DockNav/GlassNav data-ds-locked,
    // Radix data-scroll-locked) and the in-app reduced-motion toggle.
    const mo = new MutationObserver(syncEnabled);
    mo.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-scroll-locked", "style"],
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-lg-locked", "data-ds-locked", "data-reduced-motion", "style"],
    });

    fineMql.addEventListener("change", syncEnabled);
    reduceMql.addEventListener("change", syncEnabled);

    return () => {
      fineMql.removeEventListener("change", syncEnabled);
      reduceMql.removeEventListener("change", syncEnabled);
      mo.disconnect();
      destroyInstance();
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
