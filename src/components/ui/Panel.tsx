import type { ReactNode } from "react";
import { cn } from "../../lib/format";

interface PanelProps {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  as?: "section" | "div" | "article" | "aside";
  padded?: boolean;
}

export default function Panel({
  children,
  className,
  title,
  subtitle,
  actions,
  as: Tag = "section",
  padded = true,
}: PanelProps) {
  return (
    <Tag
      className={cn(
        "rounded-2xl bg-slate-950/70 border border-amber-500/20 shadow-xl shadow-black/30 backdrop-blur-sm",
        padded && "p-4 sm:p-5",
        className
      )}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="font-cinzel text-sm sm:text-base font-bold uppercase tracking-wider text-amber-300">
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </Tag>
  );
}