import { useEffect } from "react";

/**
 * Keeps CSS vars in sync so layout matches the visible viewport
 * (home indicator, Android nav bar, mobile browser chrome).
 *
 * --app-height: visualViewport height (auto-adjusts)
 * --app-safe-*: Capacitor --safe-area-inset-* with env() fallback
 * --app-vv-bottom: overlapping browser UI below the visual viewport
 * --app-pad-bottom: safe + browser chrome (shell / bottom actions)
 */
export function useViewportSafeArea(): void {
  useEffect(() => {
    const root = document.documentElement;

    const sync = () => {
      const vv = window.visualViewport;
      const height = Math.round(vv?.height ?? window.innerHeight);
      let chromeBottom = 0;
      if (vv) {
        chromeBottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      }

      root.style.setProperty("--app-height", `${height}px`);
      root.style.setProperty("--app-vv-bottom", `${Math.round(chromeBottom)}px`);

      // Prefer Capacitor-injected insets (Android WebView <140 env() bug workaround)
      const cs = getComputedStyle(root);
      const copyIfSet = (from: string, to: string) => {
        const value = cs.getPropertyValue(from).trim();
        if (value) root.style.setProperty(to, value);
      };
      copyIfSet("--safe-area-inset-top", "--app-safe-top");
      copyIfSet("--safe-area-inset-bottom", "--app-safe-bottom");
      copyIfSet("--safe-area-inset-left", "--app-safe-left");
      copyIfSet("--safe-area-inset-right", "--app-safe-right");
    };

    sync();
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);

    // Capacitor may inject insets slightly after first paint
    const t1 = window.setTimeout(sync, 50);
    const t2 = window.setTimeout(sync, 300);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);
}
