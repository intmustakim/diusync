"use client";

import { WifiOff, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function OfflineFallback() {
  const router = useRouter();

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center p-6 text-center">
      <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-destructive/10 text-destructive border border-destructive/20 shadow-sm relative">
        <div className="absolute inset-0 rounded-full animate-ping bg-destructive/20 opacity-50" />
        <WifiOff className="h-12 w-12" />
      </div>
      
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">You're Offline</h1>
      
      <p className="mb-8 max-w-md text-muted-foreground leading-relaxed">
        It looks like you've lost your internet connection. Don't worry! You can still access pages you've visited recently and check your cached class routine.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-6 py-3 font-semibold text-secondary-foreground shadow-sm hover:bg-secondary/80 transition-all border border-border"
        >
          <ArrowLeft className="h-4 w-4" /> Go Back
        </button>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
