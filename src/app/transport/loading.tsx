import React from "react";
import "./transport.css";

export default function TransportLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading campus transport schedules">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Tabs Selector Skeleton */}
      <div className="h-11 w-full max-w-md rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] mb-6" />

      {/* Route Cards Skeleton */}
      <div className="flex flex-col gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5 rounded-[18px] border border-[var(--bd)] bg-[var(--card)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="h-6 w-48 rounded bg-[var(--sub)]" />
              <div className="h-5 w-24 rounded-full bg-[var(--sub)]" />
            </div>
            <div className="h-4 w-3/4 rounded bg-[var(--sub)]" />
            <div className="flex gap-2 pt-2">
              <div className="h-8 w-28 rounded-lg bg-[var(--sub)]" />
              <div className="h-8 w-28 rounded-lg bg-[var(--sub)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

