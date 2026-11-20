import React from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  eyebrow?:
    | {
        icon?: React.ReactNode;
        text: string;
      }
    | string;
  eyebrowIcon?: React.ComponentType<{ className?: string }>;
  title: string | React.ReactNode;
  description?: string | React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  const eyebrowObj =
    typeof eyebrow === "string"
      ? { text: eyebrow, icon: EyebrowIcon ? <EyebrowIcon className="w-4 h-4" /> : undefined }
      : eyebrow;

  return (
    <div
      className={cn(
        "ph w-full flex flex-col md:flex-row md:items-end justify-between gap-4 pt-8 md:pt-12 pb-4",
        className
      )}
    >
      <div className="flex-1 min-w-0">
        {eyebrowObj && (
          <span className="ey inline-flex items-center gap-2 text-[13px] md:text-[14px] text-[var(--muted)] mb-2.5 font-medium">
            {eyebrowObj.icon && (
              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                {eyebrowObj.icon}
              </span>
            )}
            <span>{eyebrowObj.text}</span>
          </span>
        )}
        <h1 className="font-display font-extrabold text-[clamp(34px,7.5vw,72px)] leading-[1.02] tracking-[-0.04em] text-[var(--fg)] m-0 break-words">
          {title}
        </h1>
        {description && (
          <p className="text-[var(--muted)] text-[14.5px] md:text-[16px] leading-[1.55] max-w-[56ch] mt-2.5">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 mb-1 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
