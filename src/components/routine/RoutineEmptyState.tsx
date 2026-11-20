import React from "react";
import Link from "next/link";

interface RoutineEmptyStateProps {
  type?: "no-classes-today" | "no-exams-today" | "empty-routine" | "error" | "section-missing";
  dayName?: string;
  title?: string;
  description?: string;
  actionText?: string;
  actionHref?: string;
  onRetry?: () => void;
  suggestedSections?: { label: string; href: string }[];
}

export function RoutineEmptyState({
  type = "no-classes-today",
  dayName,
  title,
  description,
  actionText,
  actionHref,
  onRetry,
  suggestedSections,
}: RoutineEmptyStateProps) {
  if (type === "no-classes-today") {
    return (
      <div className="emp">
        <b>No classes today</b>
        <span>
          Nothing scheduled for {dayName || "today"}. Check the weekly view for your next class.
        </span>
      </div>
    );
  }

  if (type === "no-exams-today") {
    return (
      <div className="emp">
        <b>No exams today</b>
        <span>
          Nothing scheduled for {dayName || "today"}. Check the full schedule for your upcoming exams.
        </span>
      </div>
    );
  }

  return (
    <div className="emp">
      <b>{title || "Routine not found"}</b>
      <p className="mt-1 text-sm max-w-[48ch] mx-auto text-[var(--mut)]">
        {description || "No classes or schedules were found for this section."}
      </p>

      {suggestedSections && suggestedSections.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {suggestedSections.map((item) => (
            <Link key={item.label} href={item.href} className="btn">
              {item.label}
            </Link>
          ))}
        </div>
      )}

      {actionHref && actionText && (
        <div className="mt-5">
          <Link href={actionHref} className="btn p">
            {actionText}
          </Link>
        </div>
      )}

      {onRetry && (
        <div className="mt-5">
          <button type="button" onClick={onRetry} className="btn">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
