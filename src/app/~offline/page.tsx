"use client";

import { WifiOff, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function OfflineFallback() {
  const router = useRouter();

  return (
    <div className="flex min-h-[80vh] w-full flex-col items-center justify-center p-6 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-[18px] bg-secondary text-foreground border border-border">
        <WifiOff className="h-7 w-7" />
      </div>
      
      <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-2 block">
        Connection Interrupted
      </span>
      <h1 className="mb-3 text-2xl font-bold font-display tracking-tight text-foreground">You're Offline</h1>
      
      <p className="mb-8 max-w-md text-sm text-muted-foreground leading-relaxed">
        It looks like you've lost your internet connection. You can still access pages you've visited recently and check your cached class routine.
      </p>
      
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary transition-colors border border-border"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Go Back
        </button>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center rounded-[8px] bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90 transition-opacity"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
