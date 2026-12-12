import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/format";

type Variant = "gold" | "secondary" | "ghost" | "danger" | "emerald";
type Size = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  gold:
    "bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 hover:from-amber-300 hover:to-yellow-300 shadow-lg shadow-amber-500/20 font-bold",
  secondary:
    "bg-slate-900/85 text-slate-100 border border-amber-500/30 hover:border-amber-400/70 hover:bg-slate-800",
  ghost:
    "bg-transparent text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white hover:bg-slate-900/70",
  danger:
    "bg-rose-900/40 text-rose-100 border border-rose-500/40 hover:bg-rose-800/60 hover:border-rose-400",
  emerald:
    "bg-emerald-600/20 text-emerald-100 border border-emerald-500/40 hover:bg-emerald-600/35 hover:border-emerald-400",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-base rounded-xl gap-2.5",
  icon: "h-9 w-9 text-sm rounded-lg justify-center",
};

export default function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
        "disabled:cursor-not-allowed disabled:opacity-45 disabled:transform-none disabled:shadow-none",
        "hover:-translate-y-0.5 active:translate-y-0",
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}