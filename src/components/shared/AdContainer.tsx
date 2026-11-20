import React from "react";
import { cn } from "@/lib/utils";

export interface AdContainerProps {
  children?: React.ReactNode;
  minHeight?: number | string;
  className?: string;
  slotId?: string;
}

export function AdContainer({
  children,
  minHeight = "120px",
  className,
  slotId,
}: AdContainerProps) {
  return (
    <div
      data-ad-slot={slotId}
      className={cn(
        "w-full my-6 p-4 rounded-[18px] border border-[var(--border)] bg-[var(--card)]/50 flex flex-col items-center justify-center relative overflow-hidden transition-all duration-200",
        className
      )}
      style={{ minHeight }}
    >
      <span className="text-[11.5px] uppercase tracking-[0.1em] text-[var(--muted)] font-semibold select-none mb-2">
        Advertisement
      </span>

      <div className="w-full flex items-center justify-center overflow-hidden">
        {children || (
          <div className="text-[12px] text-[var(--muted)] opacity-60">
            Ad slot {slotId || "responsive"}
          </div>
        )}
      </div>
    </div>
  );
}
