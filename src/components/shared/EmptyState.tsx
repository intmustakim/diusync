import React from "react";
import { FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string | React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "w-full p-8 sm:p-12 md:p-16 rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--card)]/50 flex flex-col items-center justify-center text-center",
        className
      )}
    >
      <div className="w-12 h-12 rounded-[14px] bg-[var(--sub)] flex items-center justify-center text-[var(--muted)] mb-4 shrink-0">
        {icon || <FolderOpen className="w-6 h-6 stroke-[1.5]" />}
      </div>

      <h3 className="text-[17px] sm:text-[18px] font-semibold text-[var(--fg)] tracking-[-0.02em] mb-1.5">
        {title}
      </h3>

      <div className="text-[13.5px] sm:text-[14px] text-[var(--muted)] max-w-[42ch] leading-[1.55] mb-5">
        {description}
      </div>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="btn p text-[14px] h-[38px] px-4 font-medium rounded-[8px]"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
