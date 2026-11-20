import React from "react";

export function FacultyCardSkeleton() {
  return (
    <div className="flex flex-col p-3.5 min-[700px]:p-4 border border-[var(--bd)] rounded-[18px] bg-[var(--card)] text-left h-[200px] animate-pulse">
      {/* Avatar square */}
      <div className="w-[52px] h-[52px] rounded-[14px] bg-[var(--sub)] border border-[var(--bd)] mb-3.5 shrink-0" />
      {/* Name line */}
      <div className="w-3/4 h-[18px] rounded-[6px] bg-[var(--sub)] mb-2" />
      {/* Designation line */}
      <div className="w-1/2 h-3.5 rounded-[4px] bg-[var(--sub)]" />
      {/* Spacer */}
      <div className="sp" />
      {/* Bottom row */}
      <div className="bt2">
        <div className="w-12 h-5 rounded-full bg-[var(--sub)] border border-[var(--bd)]" />
        <div className="w-[30px] h-[30px] rounded-full bg-[var(--sub)] border border-[var(--bd)]" />
      </div>
    </div>
  );
}
