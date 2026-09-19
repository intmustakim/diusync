"use client";

import { useState, useEffect } from "react";
import { Download } from "lucide-react";

export function InstallPWAButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if device is iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI notify the user they can install the PWA
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Also check if already installed or running as standalone
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      setIsInstallable(false);
      setIsStandalone(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      if (isIOS) {
        alert("To install on iOS: Tap the 'Share' icon at the bottom of Safari, then tap 'Add to Home Screen'.");
      } else {
        alert("App is already installed or your browser doesn't support automatic installation.");
      }
      return;
    }
    
    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
    
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
  };

  // If we only want to show it when it's technically installable, we can return null.
  // But since users might want to see the button to get iOS instructions, we can render it.
  
  if (isStandalone) {
    return null;
  }

  return (
    <button
      onClick={handleInstallClick}
      className="mt-8 flex items-center justify-center gap-2 w-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 active:scale-[0.98] transition-all duration-200 py-3.5 rounded-2xl font-bold shadow-sm"
    >
      <Download className="h-5 w-5" />
      Download App
    </button>
  );
}
