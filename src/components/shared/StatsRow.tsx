import React from "react";
import { cn } from "@/lib/utils";

export interface StatItem {
  value: string | number;
  label: string;
  sublabel?: string;
}

export interface StatsRowProps {
  stats: StatItem[];
  className?: string;
}

export function StatsRow({ stats, className }: StatsRowProps) {
  return (
    <div
      className={cn(
        "w-full grid border border-[var(--border)] rounded-[18px] bg-[var(--card)] overflow-hidden shadow-xs",
        stats.length === 2 && "grid-cols-2",
        stats.length === 3 && "grid-cols-3",
        stats.length === 4 && "grid-cols-2 md:grid-cols-4",
        stats.length > 4 && "grid-cols-2 md:grid-cols-3 lg:grid-cols-5",
        className
      )}
    >
      {stats.map((stat, idx) => (
        <div
          key={stat.label}
          className={cn(
            "p-4 sm:p-5 md:p-6 flex flex-col justify-center",
            idx < stats.length - 1 && "border-r border-[var(--border)]",
            stats.length === 4 && idx === 1 && "border-r-0 md:border-r"
          )}
        >
          <span className="font-display font-extrabold text-[clamp(28px,5vw,44px)] leading-none text-[var(--fg)] tracking-[-0.04em] tabular-nums">
            {stat.value}
          </span>
          <span className="text-[13px] sm:text-[14px] text-[var(--muted)] mt-1.5 font-medium leading-tight">
            {stat.label}
          </span>
          {stat.sublabel && (
            <span className="text-[11.5px] text-[var(--muted)] mt-0.5 opacity-80">
              {stat.sublabel}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
