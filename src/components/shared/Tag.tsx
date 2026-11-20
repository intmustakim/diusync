import React from "react";
import { cn } from "@/lib/utils";

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "sub" | "outline" | "solid";
  icon?: React.ReactNode;
}

export function Tag({
  variant = "sub",
  icon,
  children,
  className,
  ...props
}: TagProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-0.5 rounded-full select-none whitespace-nowrap",
        variant === "sub" && "bg-[var(--sub)] text-[var(--muted)]",
        variant === "outline" && "border border-[var(--border)] text-[var(--muted)]",
        variant === "solid" && "bg-[var(--fg)] text-[var(--bg)] font-semibold",
        className
      )}
      {...props}
    >
      {icon && <span className="w-3 h-3 shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
