import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BannerBlockProps {
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  className?: string;
}

export function BannerBlock({
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: BannerBlockProps) {
  return (
    <div
      className={cn(
        "cta w-full p-6 sm:p-8 md:p-9 rounded-[12px] bg-[var(--primary)] text-[var(--on-primary)] flex flex-col md:flex-row md:items-center justify-between gap-6",
        className
      )}
    >
      <div className="max-w-[56ch]">
        <h2 className="font-display font-extrabold text-[clamp(24px,4vw,34px)] leading-[1.08] tracking-[-0.04em] text-[var(--on-primary)] m-0">
          {title}
        </h2>
        <p className="text-[14px] sm:text-[15px] opacity-80 mt-2 leading-[1.55] text-[var(--on-primary)]">
          {description}
        </p>
      </div>

      {(primaryAction || secondaryAction) && (
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          {secondaryAction &&
            (secondaryAction.href ? (
              <Link
                href={secondaryAction.href}
                className="btn text-[14px] h-[40px] px-4 font-medium rounded-[8px] bg-transparent text-[var(--on-primary)] border border-white/25 hover:border-white/50 transition-colors"
              >
                {secondaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="btn text-[14px] h-[40px] px-4 font-medium rounded-[8px] bg-transparent text-[var(--on-primary)] border border-white/25 hover:border-white/50 transition-colors"
              >
                {secondaryAction.label}
              </button>
            ))}

          {primaryAction &&
            (primaryAction.href ? (
              <Link
                href={primaryAction.href}
                className="btn p text-[14px] h-[40px] px-4 font-medium rounded-[8px] bg-[var(--on-primary)] text-[var(--primary)] border-transparent hover:opacity-95 transition-opacity"
              >
                {primaryAction.label}
              </Link>
            ) : (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="btn p text-[14px] h-[40px] px-4 font-medium rounded-[8px] bg-[var(--on-primary)] text-[var(--primary)] border-transparent hover:opacity-95 transition-opacity"
              >
                {primaryAction.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
