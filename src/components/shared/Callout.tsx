import React from "react";
import { Info, AlertTriangle, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CalloutProps {
  variant?: "default" | "info" | "warning" | "danger" | "success";
  icon?: React.ReactNode;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Callout({
  variant = "default",
  icon,
  title,
  children,
  className,
}: CalloutProps) {
  const defaultIcon = () => {
    switch (variant) {
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-[var(--warn,#b45309)]" />;
      case "danger":
        return <AlertCircle className="w-4 h-4 text-[var(--danger,#c2410c)]" />;
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-[var(--ok)]" />;
      default:
        return <Info className="w-4 h-4 text-[var(--fg)]" />;
    }
  };

  return (
    <div
      className={cn(
        "w-full p-4 rounded-[12px] border flex items-start gap-3 transition-colors",
        variant === "default" && "bg-[var(--sub)] border-[var(--border)] text-[var(--fg)]",
        variant === "info" && "bg-[var(--sub)] border-[var(--border)] text-[var(--fg)]",
        variant === "warning" && "bg-[var(--sub)] border-[var(--warn,#b45309)]/40 text-[var(--fg)]",
        variant === "danger" && "bg-[var(--sub)] border-[var(--danger,#c2410c)]/40 text-[var(--fg)]",
        variant === "success" && "bg-[var(--sub)] border-[var(--ok)]/40 text-[var(--fg)]",
        className
      )}
    >
      <div className="shrink-0 mt-0.5">{icon || defaultIcon()}</div>
      <div className="flex-1 min-w-0 text-[13.5px] leading-[1.5]">
        {title && (
          <h4 className="font-semibold text-[14px] text-[var(--fg)] mb-0.5">
            {title}
          </h4>
        )}
        <div className="text-[var(--muted)]">{children}</div>
      </div>
    </div>
  );
}
