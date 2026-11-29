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

      {/* Toolbar / Search Skeleton */}
      <div className="fd-bar mb-6">
        <div className="h-[60px] rounded-[18px] bg-[var(--sub)]" />
        <div className="h-[60px] w-28 rounded-[16px] bg-[var(--sub)]" />
      </div>

      {/* Chips Skeleton */}
      <div className="flex gap-2 overflow-hidden mb-6">
        <div className="h-11 w-36 rounded-full bg-[var(--sub)] shrink-0" />
        <div className="h-11 w-24 rounded-full bg-[var(--sub)] shrink-0" />
        <div className="h-11 w-24 rounded-full bg-[var(--sub)] shrink-0" />
        <div className="h-11 w-24 rounded-full bg-[var(--sub)] shrink-0" />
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
