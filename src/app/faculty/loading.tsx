import React from "react";
import { FacultyCardSkeleton } from "@/components/faculty/FacultyCardSkeleton";
import "./faculty.css";

export default function FacultyLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading faculty directory">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="hd mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Toolbar / Search Skeleton */}
      <div className="tb mb-8 flex flex-col sm:flex-row gap-3">
        <div className="h-[46px] flex-1 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]" />
        <div className="h-[46px] w-full sm:w-48 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]" />
      </div>

      {/* Grid of Faculty Cards */}
      <div className="fg">
        {Array.from({ length: 12 }).map((_, i) => (
          <FacultyCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

