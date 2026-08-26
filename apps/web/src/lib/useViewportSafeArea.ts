import { useEffect } from "react";

/**
 * Keeps CSS vars in sync so bottom UI stays above the home indicator
 * and the mobile browser chrome (Safari/Chrome footer that slides in).
 *
 * --app-safe-*: env(safe-area-inset-*)
 * --app-vv-bottom: overlapping browser UI below the visual viewport
 * --app-pad-bottom: safe + browser chrome (use for shell / bottom actions)
 */
export function useViewportSafeArea(): void {
  useEffect(() => {
    const root = document.documentElement;

    const sync = () => {
      const vv = window.visualViewport;
      let chromeBottom = 0;
      if (vv) {
        chromeBottom = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      }
      root.style.setProperty("--app-vv-bottom", `${Math.round(chromeBottom)}px`);
    };

    sync();
    window.visualViewport?.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);

    return () => {
      window.visualViewport?.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);
}
