import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useGameStore } from "../game/state/gameStore";
import ToastHost from "../components/ui/ToastHost";

/** Applies global preferences, initializes persistence, and tracks playtime. */
export default function GameProvider({ children }: { children: ReactNode }) {
  const initialize = useGameStore((state) => state.initialize);
  const hydrated = useGameStore((state) => state.hydrated);
  const settings = useGameStore((state) => state.settings);
  const campaignActive = useGameStore((state) => Boolean(state.campaign));
  const addPlaytime = useGameStore((state) => state.addPlaytime);
  const location = useLocation();

  useEffect(() => {
    initialize();
    if (import.meta.env.DEV) {
      (window as unknown as { __LS_STORE__?: typeof useGameStore }).__LS_STORE__ = useGameStore;
    }
  }, [initialize]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = settings.textScale;
    root.dataset.contrast = settings.contrast;
    root.dataset.reducedMotion = settings.reducedMotion ? "true" : "false";
    root.style.colorScheme = "dark";
  }, [settings.textScale, settings.contrast, settings.reducedMotion]);

  useEffect(() => {
    if (!campaignActive) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") addPlaytime(15);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [campaignActive, addPlaytime]);

  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, behavior: settings.reducedMotion ? "auto" : "smooth" });
  }, [location.pathname, location.hash, settings.reducedMotion]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.hydrated = "true";
  }, [hydrated]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-amber-400 focus:px-4 focus:py-2 focus:font-bold focus:text-slate-950"
      >
        Skip to main content
      </a>
      {children}
      <ToastHost />
    </>
  );
}