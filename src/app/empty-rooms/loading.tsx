import React from "react";

export default function EmptyRoomsLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading empty classrooms">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Day & Time Slot Filters */}
      <div className="flex flex-col gap-3 mb-8">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 w-24 rounded-[10px] bg-[var(--sub)] border border-[var(--bd)]" />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 w-36 rounded-[8px] bg-[var(--sub)] border border-[var(--bd)]" />
          ))}
        </div>
      </div>

      {/* Building Rooms Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-4 rounded-[16px] border border-[var(--bd)] bg-[var(--card)] flex flex-col gap-2.5">
            <div className="h-5 w-32 rounded bg-[var(--sub)]" />
            <div className="h-4 w-20 rounded bg-[var(--sub)]" />
            <div className="flex flex-wrap gap-1.5 pt-2">
              {Array.from({ length: 6 }).map((_, j) => (
                <div key={j} className="h-7 w-16 rounded-[6px] bg-[var(--sub)]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

