import React from "react";

export default function BloodDonorsLoading() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading blood donor network">
      <div className="ph" />

      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="h-4 w-32 rounded bg-[var(--sub)] mb-2" />
        <div className="h-10 sm:h-12 w-3/4 max-w-lg rounded-lg bg-[var(--sub)] mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-[var(--sub)]" />
      </div>

      {/* Blood Group Chips */}
      <div className="flex flex-wrap gap-2 mb-6">
        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => (
          <div key={g} className="h-9 w-16 rounded-full bg-[var(--sub)] border border-[var(--bd)]" />
        ))}
      </div>

      {/* Donors Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-4 rounded-[16px] border border-[var(--bd)] bg-[var(--card)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="h-5 w-32 rounded bg-[var(--sub)]" />
              <div className="h-6 w-10 rounded-full bg-[var(--sub)]" />
            </div>
            <div className="h-3.5 w-24 rounded bg-[var(--sub)]" />
            <div className="h-8 w-full rounded-lg bg-[var(--sub)] mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

