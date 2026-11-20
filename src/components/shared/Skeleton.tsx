import React from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "rectangular" | "circular" | "card";
}

export function Skeleton({
  variant = "rectangular",
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        "bg-[var(--sub)] animate-pulse select-none",
        variant === "text" && "h-4 rounded-[6px] w-full",
        variant === "rectangular" && "rounded-[12px]",
        variant === "circular" && "rounded-full shrink-0",
        variant === "card" && "rounded-[18px] border border-[var(--border)] min-h-[140px]",
        className
      )}
      {...props}
    />
  );
}
