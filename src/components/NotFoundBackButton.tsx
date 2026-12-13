"use client";

import { ArrowLeft } from "lucide-react";

export function NotFoundBackButton() {
  return (
    <button
      type="button"
      onClick={() => window.history?.back()}
      className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-secondary hover:bg-secondary/80 border border-border text-foreground rounded-[8px] font-semibold text-xs transition-colors cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" />
      Go Back
    </button>
  );
}
