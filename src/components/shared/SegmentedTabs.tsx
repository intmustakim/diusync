"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  count?: number | string;
  icon?: React.ReactNode;
}

export interface SegmentedTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
  tabClassName?: string;
  fullWidth?: boolean;
}

export function SegmentedTabs({
  tabs,
  activeTab,
  onChange,
  className,
  tabClassName,
  fullWidth = false,
}: SegmentedTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % tabs.length;
      onChange(tabs[nextIndex].id);
      focusTab(nextIndex);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex = (index - 1 + tabs.length) % tabs.length;
      onChange(tabs[prevIndex].id);
      focusTab(prevIndex);
    }
  };

  const focusTab = (index: number) => {
    if (listRef.current) {
      const buttons = listRef.current.querySelectorAll("button");
      buttons[index]?.focus();
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      className={cn(
        "seg flex items-center gap-1 p-1 bg-[var(--sub)] rounded-[14px] overflow-x-auto scrollbar-none",
        fullWidth && "w-full",
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const isSelected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "h-[36px] px-3.5 py-1.5 rounded-[10px] text-[13.5px] font-medium transition-all duration-150 shrink-0 select-none flex items-center justify-center gap-2",
              fullWidth && "flex-1",
              isSelected
                ? "bg-[var(--card)] text-[var(--fg)] shadow-sm font-semibold"
                : "text-[var(--muted)] hover:text-[var(--fg)] bg-transparent",
              tabClassName
            )}
          >
            {tab.icon && <span className="w-4 h-4 shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 py-0.2 text-[11px] font-semibold rounded-full tabular-nums",
                  isSelected
                    ? "bg-[var(--sub)] text-[var(--fg)]"
                    : "bg-[var(--card)] text-[var(--muted)]"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
