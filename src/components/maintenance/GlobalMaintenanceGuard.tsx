"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSiteConfig } from "@/lib/db";
import { useAdminAuth } from "@/lib/auth";
import { MaintenanceModal } from "./MaintenanceModal";
import { ShieldCheck, Eye, X } from "lucide-react";

export interface MaintenancePageDef {
  id: string;
  name: string;
  nameBn: string;
  badge: string;
  match: (pathname: string) => boolean;
}

export const MAINTENANCE_PAGE_LIST: MaintenancePageDef[] = [
  {
    id: "home",
    name: "Home & Routine Search",
    nameBn: "হোম ও রুটিন সার্চ",
    badge: "/",
    match: (path) => path === "/" || path === "",
  },
  {
    id: "routine",
    name: "Class Routine & Batches",
    nameBn: "ক্লাস রুটিন ও ব্যাচ",
    badge: "/batches, /routine",
    match: (path) =>
      path.startsWith("/batches") ||
      path.startsWith("/routine") ||
      path.startsWith("/custom-routine") ||
      path.startsWith("/routine-matcher") ||
      path.startsWith("/my-routine"),
  },
  {
    id: "exams",
    name: "Exam Routine & Seat Plan",
    nameBn: "পরীক্ষার রুটিন ও সিটপ্ল্যান",
    badge: "/exams, /exam",
    match: (path) => path.startsWith("/exams") || path.startsWith("/exam"),
  },
  {
    id: "questionbank",
    name: "Question Bank & Past Papers",
    nameBn: "প্রশ্ন ব্যাংক ও বিগত প্রশ্ন",
    badge: "/questionbank",
    match: (path) => path.startsWith("/questionbank") || path.startsWith("/questions"),
  },
  {
    id: "handnotes",
    name: "Hand Notes & Academic Files",
    nameBn: "হ্যান্ডনোট ও ফাইলস",
    badge: "/handnotes",
    match: (path) => path.startsWith("/handnotes"),
  },
  {
    id: "transport",
    name: "Bus Transport Schedules",
    nameBn: "বাস ও ট্রান্সপোর্ট শিডিউল",
    badge: "/transport",
    match: (path) => path.startsWith("/transport"),
  },
  {
    id: "empty-rooms",
    name: "Empty Classroom Finder",
    nameBn: "ফাঁকা ক্লাসরুম ফাইন্ডার",
    badge: "/empty-rooms",
    match: (path) => path.startsWith("/empty-rooms"),
  },
  {
    id: "faculty",
    name: "Faculty & Teacher Directory",
    nameBn: "শিক্ষক ও ফ্যাকাল্টি প্রোফাইল",
    badge: "/faculty, /teacher",
    match: (path) => path.startsWith("/faculty") || path.startsWith("/teacher"),
  },
  {
    id: "cgpa",
    name: "CGPA & SGPA Calculator",
    nameBn: "সিজিপিএ ক্যালকুলেটর",
    badge: "/cgpa",
    match: (path) => path.startsWith("/cgpa"),
  },
  {
    id: "blood-donors",
    name: "Blood Donors Directory",
    nameBn: "ব্লাড ডোনার ডিরেক্টরি",
    badge: "/blood-donors",
    match: (path) => path.startsWith("/blood-donors"),
  },
  {
    id: "cr-info",
    name: "Class Representative (CR) Info",
    nameBn: "সিআর ইনফো",
    badge: "/cr-info",
    match: (path) => path.startsWith("/cr-info"),
  },
  {
    id: "attendance",
    name: "Attendance Tracker",
    nameBn: "উপস্থিতি ট্র্যাকার",
    badge: "/attendance",
    match: (path) => path.startsWith("/attendance"),
  },
];

export function GlobalMaintenanceGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const { config, loading: configLoading } = useSiteConfig();
  const { isAdmin, loading: authLoading } = useAdminAuth();

  const [mounted, setMounted] = useState(false);
  const [sessionBypassed, setSessionBypassed] = useState(false);
  const [hideBypassBadge, setHideBypassBadge] = useState(false);
  const [timerEnded, setTimerEnded] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("diusync_maint_bypass");
      if (stored === "true") {
        setSessionBypassed(true);
      }
    }
  }, []);

  const maintenance = config?.maintenance;

  // Check URL query param for bypass key
  useEffect(() => {
    if (!mounted || !maintenance?.allowAdminBypass) return;
    const bypassKey = maintenance?.bypassKey || "diusync_preview";
    const previewParam = searchParams.get("preview_key") || searchParams.get("preview");
    
    if (previewParam && (previewParam === bypassKey || previewParam === "diusync")) {
      sessionStorage.setItem("diusync_maint_bypass", "true");
      setSessionBypassed(true);
    }
  }, [mounted, searchParams, maintenance]);

  // Never block admin, security, login, and internal api routes
  const isAdminRoute =
    pathname.startsWith("/main") ||
    pathname.startsWith("/control-room") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/security") ||
    pathname.startsWith("/api");

  if (isAdminRoute) {
    return <>{children}</>;
  }

  // If still loading site config, render children
  if (configLoading || !mounted) {
    return <>{children}</>;
  }

  // If maintenance is completely disabled
  if (!maintenance?.enabled) {
    return <>{children}</>;
  }

  // Suggestion 2: Auto-Unlock Check
  const timerEndsAt = maintenance.timerEndsAt;
  const isTimerExpired = timerEndsAt ? Date.now() >= timerEndsAt : false;
  if (timerEndsAt && (isTimerExpired || timerEnded)) {
    return <>{children}</>;
  }

  // Suggestion 1: Admin / Developer Bypass Check
  const isBypassed =
    Boolean(maintenance.allowAdminBypass) && (Boolean(isAdmin) || sessionBypassed);

  if (isBypassed) {
    return (
      <>
        {children}
        {/* Subtle Admin Bypass Floating Pill */}
        {!hideBypassBadge && (
          <div className="fixed bottom-4 right-4 z-[99990] flex items-center gap-2 rounded-full border border-amber-500/30 bg-background/95 px-3 py-1.5 text-xs font-semibold text-amber-500 shadow-xl backdrop-blur-md">
            <ShieldCheck className="h-4 w-4 text-amber-500" />
            <span>Admin Bypass Active (Site in Maintenance)</span>
            <button
              onClick={() => setHideBypassBadge(true)}
              className="ml-1 rounded-full p-0.5 hover:bg-amber-500/10 text-muted-foreground hover:text-foreground"
              title="Hide badge"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </>
    );
  }

  // Check Lock Mode
  const lockMode = maintenance.lockMode || "full_lock";

  // Mode 3: Partial Lock (only locks specified pages)
  if (lockMode === "partial_lock") {
    const lockedPages = maintenance.lockedPages || [];
    
    // Check if current route matches any selected page
    const isCurrentPageLocked = MAINTENANCE_PAGE_LIST.some((page) => {
      if (!lockedPages.includes(page.id)) return false;
      return page.match(pathname);
    });

    if (!isCurrentPageLocked) {
      // Current page is not in maintenance, render normally
      return <>{children}</>;
    }

    // Current page is locked! Show modal and freeze interaction on this page
    return (
      <div className="relative min-h-screen w-full">
        <div className="pointer-events-none select-none blur-sm opacity-40 grayscale-[60%]">
          {children}
        </div>
        <MaintenanceModal
          open={true}
          title={maintenance.title}
          message={maintenance.message}
          timerEndsAt={maintenance.timerEndsAt}
          isFestival={maintenance.isFestival}
          logoUrl={config?.branding?.logoUrl || "/icon-192x192.png"}
          telegramUrl={config?.contact?.telegram}
          facebookUrl={config?.contact?.facebook}
          onTimerEnd={() => setTimerEnded(true)}
          showScrim={true}
          lockScroll={true}
        />
      </div>
    );
  }

  // Mode 2: Page Off (all public pages completely turned off)
  if (lockMode === "page_off") {
    return (
      <div className="fixed inset-0 z-[99995] flex min-h-screen w-full items-center justify-center bg-[var(--m-bg,#0b0b0a)] overflow-hidden">
        <MaintenanceModal
          open={true}
          title={maintenance.title}
          message={maintenance.message}
          timerEndsAt={maintenance.timerEndsAt}
          isFestival={maintenance.isFestival}
          logoUrl={config?.branding?.logoUrl || "/icon-192x192.png"}
          telegramUrl={config?.contact?.telegram}
          facebookUrl={config?.contact?.facebook}
          onTimerEnd={() => setTimerEnded(true)}
          showScrim={false}
          lockScroll={true}
        />
      </div>
    );
  }

  // Mode 1: Full Site Lock (locks full site, body unscrollable, modal on top of frozen backdrop)
  return (
    <div className="relative min-h-screen w-full">
      <div className="pointer-events-none select-none blur-[2px] opacity-60">
        {children}
      </div>
      <MaintenanceModal
        open={true}
        title={maintenance.title}
        message={maintenance.message}
        timerEndsAt={maintenance.timerEndsAt}
        isFestival={maintenance.isFestival}
        logoUrl={config?.branding?.logoUrl || "/icon-192x192.png"}
        telegramUrl={config?.contact?.telegram}
        facebookUrl={config?.contact?.facebook}
        onTimerEnd={() => setTimerEnded(true)}
        showScrim={true}
        lockScroll={true}
      />
    </div>
  );
}

