"use client";

import React, { forwardRef } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  rightAction?: React.ReactNode;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(
  (
    {
      label,
      icon,
      rightAction,
      error,
      helperText,
      className,
      containerClassName,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={cn("w-full flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-medium text-[var(--fg)] select-none"
          >
            {label}
          </label>
        )}

        <div
          className={cn(
            "fl flex items-center gap-2.5 h-[46px] px-3.5 rounded-[12px] bg-[var(--fld)] border border-[var(--fbd)] transition-all duration-150",
            "hover:border-[var(--muted)]",
            "focus-within:border-[var(--fg)] focus-within:ring-3 focus-within:ring-[var(--fg)]/15",
            error && "border-[var(--danger,#c2410c)] focus-within:border-[var(--danger,#c2410c)] focus-within:ring-[var(--danger,#c2410c)]/15"
          )}
        >
          {icon && (
            <span className="w-[18px] h-[18px] text-[var(--muted)] flex items-center justify-center shrink-0">
              {icon}
            </span>
          )}

          <input
            id={inputId}
            ref={ref}
            className={cn(
              "flex-1 min-w-0 bg-transparent border-0 outline-none text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)] h-full",
              className
            )}
            {...props}
          />

          {rightAction && (
            <div className="shrink-0 flex items-center">{rightAction}</div>
          )}
        </div>

        {error ? (
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--danger,#c2410c)] font-medium mt-0.5">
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

Field.displayName = "Field";
