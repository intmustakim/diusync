import React from "react";

export default function RootLoading() {
  return (
    <div
      className="w flex min-h-[60vh] flex-col items-center justify-center py-24"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-3.5">
        <div className="h-8 w-8 rounded-full border-2 border-[var(--bd)] border-t-[var(--fg)] animate-spin" />
        <span className="text-[13px] font-medium text-[var(--mut)]">
          Loading page...
        </span>
      </div>
    </div>
  );
}
