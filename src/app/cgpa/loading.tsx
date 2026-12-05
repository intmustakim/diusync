import React from "react";
import "./cgpa.css";

export default function CGPALoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading CGPA calculator">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="cg-hd mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* CGPA Stat Display */}
      <div className="p-5 sm:p-6 rounded-[24px] border border-[var(--bd)] bg-[var(--card)] mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-36 rounded bg-[var(--sub)]" />
          <div className="h-12 w-28 rounded-lg bg-[var(--sub)]" />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="h-12 w-24 rounded-[10px] bg-[var(--sub)]" />
          <div className="h-12 w-24 rounded-[10px] bg-[var(--sub)]" />
        </div>
      </div>

      {/* Course Rows Skeleton */}
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)]" />
        ))}
      </div>
    </div>
  );
}

