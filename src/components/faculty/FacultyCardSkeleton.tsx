import React from "react";

export function FacultyCardSkeleton() {
  return (
    <div className="fd-c animate-pulse pointer-events-none select-none">
      {/* Avatar square with 20px radius */}
      <div className="w-16 h-16 min-[700px]:w-[72px] min-[700px]:h-[72px] rounded-[20px] bg-[var(--sub)] shrink-0" />
      {/* Name line */}
      <div className="w-3/4 h-[18px] rounded-[6px] bg-[var(--sub)]" />
      {/* Designation line */}
      <div className="w-1/2 h-3.5 rounded-[4px] bg-[var(--sub)] -mt-1" />
      {/* Footer row */}
      <div className="fd-ft mt-auto pt-2">
        <div className="w-16 h-[30px] rounded-full bg-[var(--sub)]" />
        <div className="w-9 h-9 rounded-full bg-[var(--sub)]" />
      </div>
    </div>
  );
}
