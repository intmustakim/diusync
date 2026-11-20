import React from "react";
import { cn } from "@/lib/utils";

export interface IconTileProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg";
}

export function IconTile({
  size = "md",
  children,
  className,
  ...props
}: IconTileProps) {
  return (
    <div
      className={cn(
        "bg-[var(--sub)] rounded-[12px] flex items-center justify-center shrink-0 text-[var(--fg)] select-none",
        size === "sm" && "w-[38px] h-[38px] rounded-[10px]",
        size === "md" && "w-[44px] h-[44px] rounded-[12px]",
        size === "lg" && "w-[52px] h-[52px] rounded-[14px]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
