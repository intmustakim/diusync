import React from "react";

interface FacultyEmptyStateProps {
  onClear: () => void;
}

export function FacultyEmptyState({ onClear }: FacultyEmptyStateProps) {
  return (
    <div className="fd-em">
      <b>No faculty found</b>
      <p className="text-[14px] text-[var(--mut)] mb-4">
        Try a different name, initial or department.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center justify-center h-10 px-4 rounded-xl border border-[var(--bd)] bg-[var(--card)] text-[var(--fg)] text-sm font-semibold hover:bg-[var(--sub)] transition-colors"
      >
        Clear all filters
      </button>
    </div>
  );
}
