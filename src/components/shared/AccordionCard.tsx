"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccordionCardProps {
  id?: string;
  badge?: string | React.ReactNode;
  category?: string;
  title: string | React.ReactNode;
  children: React.ReactNode;
  name?: string;
  open?: boolean;
  onToggle?: (isOpen: boolean) => void;
  className?: string;
}

export function AccordionCard({
  id,
  badge,
  category,
  title,
  children,
  name,
  open,
  onToggle,
  className,
}: AccordionCardProps) {
  return (
    <details
      id={id}
      name={name}
      open={open}
      onToggle={(e) => {
        if (onToggle) {
          onToggle((e.currentTarget as HTMLDetailsElement).open);
        }
      }}
      className={cn(
        "rt group w-full border border-[var(--border)] rounded-[18px] bg-[var(--card)] transition-all duration-200 overflow-hidden",
        "hover:border-[var(--muted)]",
        "open:border-[var(--fg)] open:shadow-md",
        className
      )}
    >
      <summary className="list-none cursor-pointer flex items-center gap-3.5 p-3.5 sm:p-4 rounded-[18px] select-none [&::-webkit-details-marker]:hidden">
        {badge && (
          <div className="rn min-w-[52px] sm:min-w-[64px] min-h-[52px] sm:min-h-[64px] p-2 rounded-[14px] bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center font-display font-extrabold text-[18px] sm:text-[22px] tracking-[-0.03em] shrink-0">
            {badge}
          </div>
        )}

        <div className="flex-1 min-w-0 pr-2">
          {category && (
            <span className="block text-[12px] sm:text-[12.5px] text-[var(--muted)] font-medium mb-0.5">
              {category}
            </span>
          )}
          <h3 className="text-[15px] sm:text-[16px] font-semibold text-[var(--fg)] tracking-[-0.015em] leading-snug break-words">
            {title}
          </h3>
        </div>

        <div className="w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--muted)] shrink-0 transition-transform duration-250 group-open:rotate-180 group-open:text-[var(--fg)] group-open:border-[var(--fg)]">
          <ChevronDown className="w-4 h-4" />
        </div>
      </summary>

      <div className="p-4 sm:p-5 pt-2 border-t border-[var(--border)] mt-1 text-[14px] text-[var(--fg)]">
        {children}
      </div>
    </details>
  );
}
