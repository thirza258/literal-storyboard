import { useGameStore } from "../../game/state/gameStore";
import { cn } from "../../lib/format";

const TONE = {
  info: "border-sky-500/40 bg-sky-950/90 text-sky-100",
  success: "border-emerald-500/40 bg-emerald-950/90 text-emerald-100",
  warning: "border-amber-500/40 bg-amber-950/90 text-amber-100",
  danger: "border-rose-500/40 bg-rose-950/90 text-rose-100",
};

const ICON = { info: "ℹ️", success: "✓", warning: "⚠", danger: "✕" };

export default function ToastHost() {
  const toast = useGameStore((state) => state.toast);
  const dismiss = useGameStore((state) => state.dismissToast);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-3 sm:bottom-5 sm:right-5 sm:left-auto sm:justify-end" aria-live="polite">
      <div
        className={cn(
          "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3 shadow-2xl backdrop-blur-md ls-pop-in",
          TONE[toast.tone]
        )}
        role="status"
      >
        <span aria-hidden="true" className="text-base leading-5">
          {ICON[toast.tone]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{toast.title}</p>
          {toast.detail && <p className="mt-0.5 text-xs opacity-85">{toast.detail}</p>}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss notification"
          className="rounded px-1 text-xs opacity-60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          ✕
        </button>
      </div>
    </div>
  );
}