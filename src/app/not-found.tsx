"use client";

import Link from "next/link";
import { Home, ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative min-h-[80vh] flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md w-full bg-card border border-border rounded-[18px] p-8 sm:p-10 shadow-sm flex flex-col items-center">
        <div className="h-14 w-14 rounded-[12px] bg-secondary border border-border flex items-center justify-center mb-5 text-foreground">
          <Search className="h-7 w-7" />
        </div>

        <div className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground mb-2">Error 404</div>
        <h1 className="text-4xl sm:text-5xl font-black font-display tracking-tight text-foreground mb-3">
          Page Not Found
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          The page you are looking for doesn&apos;t exist, has been moved, or the routine link might be outdated.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
          <Link
            href="/"
            className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-foreground text-background rounded-[8px] font-semibold text-xs hover:opacity-90 transition-opacity"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>

          <button
            onClick={() => window.history?.back()}
            className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary hover:bg-secondary/80 border border-border text-foreground rounded-[8px] font-semibold text-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
