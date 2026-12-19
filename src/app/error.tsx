"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center px-5 py-16 bg-[var(--bg)] text-[var(--fg)]">
      <div className="max-w-md w-full rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-6 text-center space-y-4">
        <h2 className="text-xl font-bold">Something went wrong</h2>
        <p className="text-sm text-[var(--mut)]">
          This page encountered an unexpected error. Try reloading or returning to the homepage.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              try {
                reset();
              } catch {
                window.location.reload();
              }
            }}
            className="h-10 px-4 rounded-lg bg-[var(--pri)] text-[var(--onpri)] text-sm font-semibold cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/"
            className="h-10 px-4 rounded-lg border border-[var(--bd)] bg-[var(--sub)] text-[var(--fg)] text-sm font-semibold inline-flex items-center"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
