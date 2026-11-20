import React from "react";
import { IconTile } from "./IconTile";
import { cn } from "@/lib/utils";

export interface InfoCardProps {
  icon?: React.ReactNode;
  title: string;
  description: string | React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

export function InfoCard({
  icon,
  title,
  description,
  className,
  footer,
}: InfoCardProps) {
  return (
    <div
      className={cn(
        "gc p-5 sm:p-6 border border-[var(--border)] rounded-[18px] bg-[var(--card)] flex flex-col justify-between transition-all duration-200",
        className
      )}
    >
      <div>
        {icon && (
          <div className="mb-4 sm:mb-5">
            <IconTile>{icon}</IconTile>
          </div>
        )}
        <h3 className="text-[17px] sm:text-[18px] font-semibold text-[var(--fg)] tracking-[-0.02em] leading-snug mb-2">
          {title}
        </h3>
        <div className="text-[13.5px] sm:text-[14px] text-[var(--muted)] leading-[1.55]">
          {description}
        </div>
      </div>

      {footer && <div className="mt-4 pt-3 border-t border-[var(--border)]">{footer}</div>}
    </div>
  );
}
