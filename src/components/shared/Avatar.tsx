import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface AvatarProps {
  src?: string | null;
  alt?: string;
  initials?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
  className?: string;
}

export function Avatar({
  src,
  alt = "Avatar",
  initials,
  name,
  size = "md",
  online = false,
  className,
}: AvatarProps) {
  const getInitials = () => {
    if (initials) return initials.slice(0, 3).toUpperCase();
    if (name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return "?";
  };

  const sizeClasses = {
    sm: "w-8 h-8 text-[12px]",
    md: "w-10 h-10 text-[14px]",
    lg: "w-13 h-13 text-[18px]",
    xl: "w-18 h-18 text-[24px]",
  };

  const dotSizeClasses = {
    sm: "w-2 h-2 bottom-0 right-0 ring-1",
    md: "w-2.5 h-2.5 bottom-0 right-0 ring-2",
    lg: "w-3 h-3 bottom-0.5 right-0.5 ring-2",
    xl: "w-4 h-4 bottom-1 right-1 ring-3",
  };

  return (
    <div className={cn("relative inline-flex shrink-0 select-none", className)}>
      <div
        className={cn(
          "rounded-full overflow-hidden bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center font-display font-extrabold text-[var(--fg)] tracking-[-0.03em]",
          sizeClasses[size]
        )}
      >
        {src ? (
          <Image
            src={src}
            alt={alt}
            width={72}
            height={72}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <span>{getInitials()}</span>
        )}
      </div>

      {online && (
        <span
          className={cn(
            "absolute rounded-full bg-[var(--ok)] ring-[var(--card)]",
            dotSizeClasses[size]
          )}
        />
      )}
    </div>
  );
}
