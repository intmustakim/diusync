"use client";

import React, { forwardRef, useState, useEffect } from "react";
import { ChevronDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchableDropdown, DropdownOption } from "@/components/ui/SearchableDropdown";

export interface SelectOption {
  value: string;
  label: string;
  count?: number | string;
  disabled?: boolean;
}

export interface SelectFieldProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  icon?: React.ReactNode;
  options?: SelectOption[];
  error?: string;
  helperText?: string;
  placeholder?: string;
  containerClassName?: string;
  searchPlaceholder?: string;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  (
    {
      label,
      icon,
      options,
      children,
      error,
      helperText,
      className,
      containerClassName,
      id,
      value,
      defaultValue,
      onChange,
      disabled,
      placeholder,
      searchPlaceholder,
      required,
      ...props
    },
    ref
  ) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    const [currentVal, setCurrentVal] = useState<string>(
      (value !== undefined ? value : defaultValue !== undefined ? defaultValue : "") as string
    );

    useEffect(() => {
      if (value !== undefined) {
        setCurrentVal(value as string);
      }
    }, [value]);

    // When options array is passed, render the rich Questionbank SearchableDropdown
    if (options && options.length > 0) {
      return (
        <div className={cn("w-full", containerClassName)}>
          <SearchableDropdown
            id={selectId}
            label={label}
            icon={icon}
            value={currentVal}
            onChange={(newVal) => {
              setCurrentVal(newVal);
              if (onChange) {
                // Synthetic change event for standard onChange handlers
                const syntheticEvent = {
                  target: { value: newVal, name: props.name || selectId },
                  currentTarget: { value: newVal, name: props.name || selectId },
                } as unknown as React.ChangeEvent<HTMLSelectElement>;
                onChange(syntheticEvent);
              }
            }}
            options={options}
            placeholder={placeholder || (label ? `Select ${label}` : "Select an option")}
            searchPlaceholder={searchPlaceholder || (label ? `Search ${label.toLowerCase()}...` : "Search options...")}
            error={error}
            required={required}
            disabled={disabled}
            className={className}
          />
          {helperText && !error && (
            <p className="text-[12px] text-[var(--muted)] mt-1">{helperText}</p>
          )}
          {/* Hidden select for form compatibility / native ref */}
          <select
            ref={ref}
            id={`${selectId}-hidden`}
            value={currentVal}
            onChange={(e) => {
              setCurrentVal(e.target.value);
              if (onChange) onChange(e);
            }}
            disabled={disabled}
            required={required}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            {...props}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    return (
      <div className={cn("w-full flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-[13px] font-bold text-[var(--fg)] select-none flex items-center justify-between"
          >
            <span>
              {label} {required && <b className="text-[#e5484d] font-bold">*</b>}
            </span>
          </label>
        )}

        <div
          className={cn(
            "fl relative flex items-center gap-2.5 h-[46px] px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] transition-all duration-150",
            "hover:border-[var(--muted)]",
            "focus-within:border-[var(--fg)] focus-within:ring-2 focus-within:ring-[var(--fg)]/15",
            error && "border-[#e5484d] focus-within:border-[#e5484d] focus-within:ring-[#e5484d]/15"
          )}
        >
          {icon && (
            <span className="w-[18px] h-[18px] text-[var(--muted)] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}

          <select
            id={selectId}
            ref={ref}
            value={value}
            defaultValue={defaultValue}
            onChange={onChange}
            disabled={disabled}
            required={required}
            className={cn(
              "flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-[var(--fg)] h-full cursor-pointer appearance-none pr-6 font-sans",
              className
            )}
            {...props}
          >
            {children}
          </select>

          <ChevronDown className="w-4 h-4 text-[var(--mut)] pointer-events-none absolute right-3 shrink-0" />
        </div>

        {error ? (
          <div className="flex items-center gap-1.5 text-[12px] text-[#e5484d] font-medium mt-0.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : helperText ? (
          <p className="text-[12px] text-[var(--muted)] mt-0.5">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

SelectField.displayName = "SelectField";
