import React from "react";

export default function BatchesLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading batches">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
      </div>

      {/* Batches Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-20 rounded-[14px] bg-[var(--card)] border border-[var(--bd)] p-3 flex flex-col justify-between">
            <div className="h-5 w-16 rounded bg-[var(--sub)]" />
            <div className="h-3.5 w-24 rounded bg-[var(--sub)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

