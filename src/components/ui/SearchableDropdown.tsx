"use client";

import React, { useState, useRef, useEffect, useId } from "react";
import { ChevronDown, Check, Search, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  value: string;
  label: string;
  count?: number | string;
  disabled?: boolean;
}

export interface SearchableDropdownProps {
  label?: string;
  icon?: React.ReactNode;
  value: string;
  onChange: (val: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  id?: string;
  containerClassName?: string;
}

export function SearchableDropdown({
  label,
  icon,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Search options...",
  error,
  required,
  disabled,
  className,
  triggerClassName,
  menuClassName,
  id,
  containerClassName,
}: SearchableDropdownProps) {
  const generatedId = useId();
  const dropdownId = id || generatedId;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 30);
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        setSearchQuery("");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = options.filter((opt) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      opt.label.toLowerCase().includes(query) ||
      opt.value.toLowerCase().includes(query)
    );
  });

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full flex flex-col gap-1.5", isOpen ? "z-[150]" : "z-10", containerClassName)}
    >
      {label && (
        <label
          htmlFor={dropdownId}
          className="text-[13px] font-bold text-[var(--fg)] tracking-tight select-none flex items-center justify-between"
        >
          <span>
            {label} {required && <b className="text-[#e5484d] font-bold">*</b>}
          </span>
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        id={dropdownId}
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
            setSearchQuery("");
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={cn(
          "w-full h-[46px] flex items-center justify-between px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] text-[var(--fg)] text-[13.5px] font-medium transition-all duration-150 cursor-pointer outline-none select-none text-left",
          "hover:border-[var(--mut)] hover:bg-[var(--sub)]",
          isOpen && "border-[var(--fg)] ring-2 ring-[var(--fg)]/15 bg-[var(--card)]",
          value && !isOpen && "border-[var(--fbd)] bg-[var(--fld)] font-semibold",
          error && "border-[#e5484d] focus:border-[#e5484d] ring-2 ring-[#e5484d]/20",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          triggerClassName,
          className
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {icon && (
            <span className="w-4 h-4 text-[var(--mut)] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}
          <span
            className={cn(
              "truncate flex-1 min-w-0",
              !selectedOption && "text-[var(--mut)] font-normal",
              selectedOption && "text-[var(--fg)] font-semibold"
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-[var(--mut)] shrink-0 transition-transform duration-200 ml-2",
            isOpen && "rotate-180 text-[var(--fg)]"
          )}
        />
      </button>

      {/* Dropdown Popover Menu matching questionbank exactly */}
      {isOpen && (
        <div
          role="listbox"
          className={cn(
            "absolute top-[calc(100%+6px)] left-0 min-w-full sm:min-w-[260px] max-w-[calc(100vw-32px)] z-[120] bg-[var(--card)] border border-[var(--bd)] rounded-[14px] p-2 shadow-2xl flex flex-col max-h-[320px] animate-in fade-in-0 zoom-in-95 duration-150 origin-top",
            menuClassName
          )}
          style={{
            boxShadow:
              "0 18px 38px -4px color-mix(in srgb, var(--fg) 16%, transparent), 0 0 0 1px var(--bd)",
          }}
        >
          {/* Search Input Box */}
          <div className="px-1 pb-2">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-3 text-[var(--mut)] pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-[38px] pl-8 pr-3 rounded-[8px] bg-[var(--fld)] border border-[var(--fbd)] text-[13px] text-[var(--fg)] placeholder:text-[var(--mut)] outline-none transition-colors focus:border-[var(--fg)] font-sans"
              />
            </div>
          </div>

          {/* Options List */}
          <div
            className="flex-1 overflow-y-auto max-h-[240px] space-y-0.5 pr-0.5"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor:
                "color-mix(in srgb, var(--fg) 20%, transparent) transparent",
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--mut)]">
                No matching options found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchQuery("");
                    }}
                    className={cn(
                      "w-full px-3 py-2 rounded-[8px] text-[13.5px] text-left transition-colors flex items-center justify-between gap-2 cursor-pointer font-sans",
                      isSelected
                        ? "bg-[var(--fg)]/10 text-[var(--fg)] font-semibold"
                        : "text-[var(--fg)] hover:bg-[var(--sub)] font-normal",
                      opt.disabled && "opacity-40 cursor-not-allowed pointer-events-none"
                    )}
                  >
                    <span className="truncate flex-1 min-w-0">{opt.label}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {opt.count !== undefined && (
                        <span className="text-[11.5px] text-[var(--mut)] tabular-nums font-mono">
                          {opt.count}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="w-4 h-4 text-[var(--fg)] shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-[12.5px] text-[#e5484d] font-medium mt-0.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
