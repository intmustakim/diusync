import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  message?: string | React.ReactNode;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message = "An error occurred while loading this section. Please try again.",
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "w-full p-8 sm:p-10 rounded-[18px] border border-[var(--danger,#c2410c)]/30 bg-[var(--card)] flex flex-col items-center justify-center text-center",
        className
      )}
    >
      <div className="w-12 h-12 rounded-[14px] bg-[var(--danger,#c2410c)]/10 text-[var(--danger,#c2410c)] flex items-center justify-center mb-4 shrink-0">
        <AlertCircle className="w-6 h-6 stroke-[1.7]" />
      </div>

      <h3 className="text-[17px] sm:text-[18px] font-semibold text-[var(--fg)] tracking-[-0.02em] mb-1.5">
        {title}
      </h3>

      <div className="text-[13.5px] sm:text-[14px] text-[var(--muted)] max-w-[44ch] leading-[1.55] mb-5">
        {message}
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn text-[14px] h-[38px] px-4 font-medium rounded-[8px] flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Try again</span>
        </button>
      )}
    </div>
  );
}
