import React from "react";

export default function AttendanceLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading attendance tracker">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="p-5 rounded-[18px] border border-[var(--bd)] bg-[var(--card)] flex flex-col gap-2">
            <div className="h-4 w-24 rounded bg-[var(--sub)]" />
            <div className="h-8 w-16 rounded bg-[var(--sub)]" />
          </div>
        ))}
      </div>

      {/* Subject Attendance Cards */}
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-4 rounded-[16px] border border-[var(--bd)] bg-[var(--card)] flex items-center justify-between">
            <div className="flex flex-col gap-1.5">
              <div className="h-5 w-40 rounded bg-[var(--sub)]" />
              <div className="h-3.5 w-24 rounded bg-[var(--sub)]" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-20 rounded-[8px] bg-[var(--sub)]" />
              <div className="h-9 w-20 rounded-[8px] bg-[var(--sub)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

