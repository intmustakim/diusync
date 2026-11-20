import React from "react";

export default function AcademicLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading academic services">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-8">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Grid of Academic Hub Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-5 rounded-[20px] border border-[var(--bd)] bg-[var(--card)] flex flex-col gap-3 h-[180px]">
            <div className="h-10 w-10 rounded-[12px] bg-[var(--sub)]" />
            <div className="h-5 w-36 rounded bg-[var(--sub)]" />
            <div className="h-3.5 w-full rounded bg-[var(--sub)]" />
            <div className="h-3.5 w-3/4 rounded bg-[var(--sub)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

