import { cn } from "../../lib/format";

interface ProgressBarProps {
  value: number;
  max: number;
  tone?: "amber" | "emerald" | "rose" | "sky" | "violet";
  label?: string;
  valueLabel?: string;
  className?: string;
  height?: "sm" | "md";
}

const TONES = {
  amber: "from-amber-400 to-yellow-400",
  emerald: "from-emerald-500 to-teal-400",
  rose: "from-rose-500 to-red-400",
  sky: "from-sky-500 to-cyan-400",
  violet: "from-violet-500 to-fuchsia-400",
};

export default function ProgressBar({
  value,
  max,
  tone = "amber",
  label,
  valueLabel,
  className,
  height = "md",
}: ProgressBarProps) {
  const width = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn("space-y-1", className)}>
      {(label || valueLabel) && (
        <div className="flex justify-between gap-2 text-[11px] text-slate-400">
          {label && <span>{label}</span>}
          {valueLabel && <span className="font-mono tabular-nums">{valueLabel}</span>}
        </div>
      )}
      <div
        className={cn(
          "w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800",
          height === "sm" ? "h-1.5" : "h-2.5"
        )}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label ?? "Progress"}
      >
        <div
          className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", TONES[tone])}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}