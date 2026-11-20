import React from "react";
import { cn } from "@/lib/utils";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  count?: number | string;
  icon?: React.ReactNode;
}

export function Chip({
  selected = false,
  count,
  icon,
  children,
  className,
  ...props
}: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "chip inline-flex items-center gap-1.5 h-[30px] px-3.5 rounded-full border text-[13px] font-medium transition-all duration-150 select-none whitespace-nowrap cursor-pointer",
        selected
          ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)] font-semibold shadow-xs"
          : "bg-transparent text-[var(--fg)] border-[var(--border)] hover:border-[var(--muted)]",
        className
      )}
      {...props}
    >
      {icon && <span className="w-3.5 h-3.5 shrink-0">{icon}</span>}
      <span>{children}</span>
      {count !== undefined && (
        <span
          className={cn(
            "text-[11px] font-semibold px-1.5 py-0.2 rounded-full tabular-nums",
            selected
              ? "bg-[var(--bg)]/20 text-[var(--bg)]"
              : "bg-[var(--sub)] text-[var(--muted)]"
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
