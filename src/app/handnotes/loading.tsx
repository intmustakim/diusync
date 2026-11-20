import React from "react";
import "./handnotes.css";

export default function HandnotesLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading study materials">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="nt-hd mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Search & Upload Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="h-12 flex-1 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)]" />
        <div className="h-12 w-full sm:w-36 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)]" />
      </div>

      {/* Department Filter Chips */}
      <div className="flex flex-wrap gap-2 mb-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-8 w-20 rounded-full bg-[var(--sub)] border border-[var(--bd)]" />
        ))}
      </div>

      {/* Notes Grid */}
      <div className="nt-g">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="nt-sk h-[220px] rounded-[18px] bg-[var(--sub)] border border-[var(--bd)]" />
        ))}
      </div>
    </div>
  );
}

