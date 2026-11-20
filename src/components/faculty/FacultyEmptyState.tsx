import React from "react";

interface FacultyEmptyStateProps {
  onClear: () => void;
}

export function FacultyEmptyState({ onClear }: FacultyEmptyStateProps) {
  return (
    <div className="emp">
      <b>No faculty found</b>
      Try a different name or initial, or pick another department.
      <br />
      <button type="button" className="btn" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}
