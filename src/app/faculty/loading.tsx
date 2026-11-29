import React from "react";
import { FacultyCardSkeleton } from "@/components/faculty/FacultyCardSkeleton";
import "./faculty.css";

export default function FacultyLoading() {
  return (
    <div className="w animate-pulse faculty-page" aria-busy="true" aria-label="Loading faculty directory">
      {/* Header Skeleton */}
      <div className="fd-h mb-8">
        <div className="h-4 w-36 rounded-full bg-[var(--sub)] mb-4" />
        <div className="h-14 sm:h-20 w-3/4 max-w-md rounded-2xl bg-[var(--sub)] mb-4" />
        <div className="h-4 w-2/3 max-w-lg rounded-full bg-[var(--sub)]" />
      </div>

      {/* Toolbar: Search + View toggle in same row */}
      <div className="fd-bar mb-3">
        <div className="h-[52px] sm:h-[60px] flex-1 rounded-[16px] sm:rounded-[18px] bg-[var(--sub)]" />
        <div className="h-[52px] sm:h-[60px] w-24 sm:w-28 rounded-[14px] sm:rounded-[16px] bg-[var(--sub)]" />
      </div>

      {/* Dropdown Skeleton: 2 Dropdowns in same row */}
      <div className="fd-dd-row mb-6">
        <div className="h-12 sm:h-[52px] rounded-[14px] sm:rounded-[16px] bg-[var(--sub)]" />
        <div className="h-12 sm:h-[52px] rounded-[14px] sm:rounded-[16px] bg-[var(--sub)]" />
      </div>

      {/* Grid of Faculty Cards */}
      <div className="fd-gr">
        {Array.from({ length: 12 }).map((_, i) => (
          <FacultyCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
