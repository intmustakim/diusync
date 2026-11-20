import React from "react";

export function RoutineSkeleton() {
  return (
    <div className="w animate-pulse" aria-busy="true" aria-label="Loading class routine">
      <div className="ph" />

      {/* Header Card Skeleton */}
      <div className="rh">
        <div>
          <div className="brand">
            <div className="h-[44px] w-[44px] rounded-[12px] bg-[var(--sub)]" />
            <div className="flex flex-col gap-1.5">
              <div className="h-3.5 w-48 rounded bg-[var(--sub)]" />
              <div className="h-3 w-32 rounded bg-[var(--sub)]" />
            </div>
          </div>
          <div className="h-12 sm:h-16 w-3/4 rounded-lg bg-[var(--sub)] mt-2" />
        </div>
        <div className="meta">
          <div className="h-[32px] w-36 rounded-full bg-[var(--sub)]" />
          <div className="h-3 w-28 rounded bg-[var(--sub)]" />
          <div className="h-3 w-36 rounded bg-[var(--sub)]" />
        </div>
      </div>

      {/* Action Bar Skeleton */}
      <div className="ac mt-3.5">
        <div className="h-[38px] w-28 rounded-[8px] bg-[var(--sub)]" />
        <div className="h-[38px] w-24 rounded-[8px] bg-[var(--sub)]" />
        <div className="h-[38px] w-32 rounded-[8px] bg-[var(--sub)]" />
        <div className="h-[38px] w-20 rounded-[8px] bg-[var(--sub)]" />
        <div className="h-[38px] w-20 rounded-[8px] bg-[var(--sub)]" />
        <span className="gap" />
        <div className="h-[38px] w-32 rounded-[8px] bg-[var(--sub)]" />
        <div className="h-[38px] w-36 rounded-[8px] bg-[var(--sub)]" />
      </div>

      {/* Weekly Grid Skeleton (Desktop Only) */}
      <div className="gv">
        <div className="gt">
          {Array.from({ length: 8 * 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-[12px] bg-[var(--sub)]" />
          ))}
        </div>
      </div>

      {/* List View Skeleton (2 Day Cards) */}
      <div className="lt">
        <div className="seg max-w-[260px] mb-3.5">
          <div className="h-9 w-full rounded-[10px] bg-[var(--sub)]" />
        </div>

        <div className="dl">
          {[1, 2].map((cardIdx) => (
            <div key={cardIdx} className="dg">
              <div className="dh">
                <div className="h-4 w-28 rounded bg-[var(--sub)]" />
                <div className="h-4 w-16 rounded bg-[var(--sub)] ml-auto" />
              </div>
              <div className="flex flex-col">
                {[1, 2].map((rowIdx) => (
                  <div key={rowIdx} className="rw">
                    <div className="h-4 w-32 rounded bg-[var(--sub)]" />
                    <div className="h-7 w-24 rounded-[8px] bg-[var(--sub)]" />
                    <div className="cs flex flex-col gap-1.5 mt-2">
                      <div className="h-4 w-24 rounded bg-[var(--sub)]" />
                      <div className="h-3.5 w-64 rounded bg-[var(--sub)]" />
                      <div className="h-3 w-40 rounded bg-[var(--sub)]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ height: "72px" }} />
    </div>
  );
}
