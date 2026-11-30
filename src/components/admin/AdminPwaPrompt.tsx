"use client";

import React, { useEffect, useState } from "react";
import { Download, X, Shield } from "lucide-react";

export function AdminPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // 1. Check if already installed & running as standalone PWA
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    if (isRunningStandalone) {
      setIsStandalone(true);
      return;
    }

    // 2. Check if user dismissed recently
    const dismissedUntil = localStorage.getItem("diusync_admin_pwa_dismissed");
    if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
      return;
    }

    // 3. Listen for browser install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const handleCustomOpen = () => {
      setShowPrompt(true);
      if (deferredPrompt) {
        deferredPrompt.prompt();
      } else {
        alert(
          "To install DIUSync Admin App:\n\n• On Mobile: Tap your browser menu (3 dots or Share icon) -> Select 'Install app' or 'Add to Home Screen'.\n• On Desktop Chrome / Edge: Click the 'Install' icon in your browser address bar on the right."
        );
      }
    };
    window.addEventListener("diusync:open-admin-install", handleCustomOpen);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("diusync:open-admin-install", handleCustomOpen);
    };
  }, [deferredPrompt]);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // Fallback hint for iOS or unsupported browsers
      alert(
        "To install DIUSync Admin:\n\n• On iOS Safari: Tap Share (square with arrow) -> 'Add to Home Screen'\n• On Android Chrome: Tap 3 dots menu -> 'Install app' or 'Add to Home screen'\n• On PC/Mac: Click the Install icon in the browser address bar."
      );
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Dismiss for 7 days
    localStorage.setItem(
      "diusync_admin_pwa_dismissed",
      String(Date.now() + 7 * 24 * 60 * 60 * 1000)
    );
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-24px)] max-w-md animate-in fade-in slide-in-from-top-4 duration-200">
      <div className="bg-[#18181b]/95 backdrop-blur-md border border-[#27272a] shadow-2xl rounded-2xl p-3 flex items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 text-blue-400">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold truncate flex items-center gap-1.5">
              <span>Install Admin App</span>
              <span className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                PWA
              </span>
            </h4>
            <p className="text-xs text-zinc-400 truncate">
              Manage campus operations directly from your home screen
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleInstall}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/30"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            className="w-8 h-8 rounded-xl hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
