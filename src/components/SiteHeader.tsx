"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useSiteConfig, useBroadcasts } from "@/lib/db";
import { usePersonalization } from "@/hooks/use-personalization";
import { useMenuSheet } from "@/context/menu-sheet-context";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { SettingsDrawer } from "./SettingsDrawer";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, get } from "firebase/database";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { UserCheck, ShieldCheck, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { config } = useSiteConfig();
  const { broadcasts } = useBroadcasts();
  const { savedRoutine, savedTeacher, facultyTeacherId } = usePersonalization();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { isOpen: isMenuOpen, close: closeMenu } = useMenuSheet();

  const activeBroadcasts = broadcasts.filter((b) => b.active);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [crStatus, setCrStatus] = useState<"none" | "pending" | "approved">("none");
  const [isOuterDrawerOpen, setIsOuterDrawerOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    let isActive = true;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        if (isActive) setCrStatus("none");
        return;
      }

      const cacheKey = `diusync_cr_status_${(user.email || user.uid).toLowerCase()}`;
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as { status?: "none" | "pending" | "approved"; ts?: number };
          if (parsed?.status && typeof parsed.ts === "number" && Date.now() - parsed.ts < 120_000) {
            if (isActive) setCrStatus(parsed.status);
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }

      void get(ref(db, "crRequests"))
        .then((snapshot) => {
          if (!isActive) return;
          let nextStatus: "none" | "pending" | "approved" = "none";
          if (snapshot.exists()) {
            const data = snapshot.val();
            const reqs = Object.values(data) as any[];
            const myReq = reqs.find(
              (r) =>
                (r?.userEmail || r?.email || "").toLowerCase() ===
                (user.email || "").toLowerCase()
            );
            if (myReq?.status) {
              nextStatus = myReq.status;
            }
          }
          setCrStatus(nextStatus);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ status: nextStatus, ts: Date.now() }));
          } catch {
            // Ignore storage errors
          }
        })
        .catch((err) => {
          console.warn("SiteHeader crRequests fetch error:", err);
        });
    });
    return () => {
      isActive = false;
      unsubscribeAuth();
    };
  }, []);

  const routineHref = savedRoutine
    ? `/routine/my-routine`
    : savedTeacher
      ? `/teacher/${encodeURIComponent(savedTeacher.department || "all")}/${encodeURIComponent(savedTeacher.initials)}`
      : "/batches";

  const isRoutineActive =
    pathname?.startsWith("/routine") ||
    pathname?.startsWith("/teacher/") ||
    pathname === "/batches" ||
    pathname?.startsWith("/exams/") ||
    pathname?.startsWith("/exam/");

  const isAcademicActive = pathname === "/academic" || pathname?.startsWith("/academic/");
  const isRoomsActive = pathname === "/empty-rooms" || pathname?.startsWith("/empty-rooms/");
  const isMenuActive = pathname === "/menu" || pathname?.startsWith("/menu");

  const renderLoginButton = () => {
    if (facultyTeacherId) {
      return (
        <Link href="/faculty/dashboard" className="btn p text-[14px] h-[36px] px-3.5">
          Portal
        </Link>
      );
    }

    if (crStatus === "approved") {
      return (
        <Link href="/profile" className="btn p text-[14px] h-[36px] px-3.5">
          Profile
        </Link>
      );
    }

    if (crStatus === "pending") {
      return (
        <Link
          href="/crs"
          className="btn p text-[14px] h-[36px] px-3.5"
        >
          Status
        </Link>
      );
    }

    return (
      <button
        onClick={() => setIsOuterDrawerOpen(true)}
        className="btn p text-[14px] h-[36px] px-3.5"
      >
        Log in
      </button>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-[60] w-full flex flex-col items-center bg-[var(--bg)] border-b border-[var(--border)] pt-[env(safe-area-inset-top,0px)]">
        {config.announcement ? (
          <div className="w-full bg-[var(--primary)] text-[var(--on-primary)] px-4 py-1.5 text-center text-[12px] font-semibold tracking-wide">
            {config.announcement}
          </div>
        ) : null}
        <div className="w nav">
          {/* Logo Left */}
          <Link href="/" className="lg">
            <Image
              src="/icon-192x192.png"
              alt="DIU Sync Logo"
              width={28}
              height={28}
              unoptimized
              priority
              className="w-7 h-7 rounded-[7px] object-contain shrink-0"
            />
            <span>{config.branding?.siteName || "DIU Sync"}</span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="links" id="nv" aria-label="Main">
            <Link
              href="/"
              prefetch={false}
              className={cn((pathname === "/" || pathname === "/exams") && "on")}
            >
              Dashboard
            </Link>
            <Link href={routineHref} prefetch={false} className={cn(isRoutineActive && "on")}>
              Routine
            </Link>
            <Link href="/academic" prefetch={false} className={cn(isAcademicActive && "on")}>
              Academic
            </Link>
            <Link href="/notes" prefetch={false} className={cn(pathname?.startsWith("/notes") && "on")}>
              Notes
            </Link>
            <Link href="/empty-rooms" prefetch={false} className={cn(isRoomsActive && "on")}>
              Rooms
            </Link>
            <Link
              href="/menu"
              prefetch={false}
              className={cn(isMenuActive && "on")}
              onClick={() => {
                if (isMenuOpen) closeMenu();
              }}
            >
              Menu
            </Link>
          </nav>

          {/* Right Action Icons & Login */}
          <div className="rt">
            <button
              type="button"
              className="btn ic relative"
              aria-label="Notifications"
              onClick={() => setNotificationsOpen(true)}
            >
              <svg className="i" viewBox="0 0 24 24">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0" />
              </svg>
              {mounted && activeBroadcasts.length > 0 && (
                <span className="absolute top-2 right-2 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ok)] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--ok)]" />
                </span>
              )}
            </button>

            <button
              type="button"
              className="btn ic"
              id="th"
              aria-label="Toggle theme"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {mounted && resolvedTheme === "dark" ? (
                <svg className="i" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              ) : (
                <svg className="i" viewBox="0 0 24 24">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="btn ic"
              id="settings-btn"
              aria-label="Settings"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="w-[18px] h-[18px]" strokeWidth={1.7} />
            </button>

            {renderLoginButton()}
          </div>
        </div>
      </header>

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Settings Drawer */}
      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Login Portal Drawer */}
      <Drawer open={isOuterDrawerOpen} onOpenChange={setIsOuterDrawerOpen}>
        <DrawerContent className="bg-[var(--card)] border-t border-[var(--border)] text-[var(--fg)] p-6 sm:p-7 max-w-[420px] mx-auto w-full outline-none rounded-t-[24px] shadow-2xl">
          <DrawerTitle className="text-xl font-bold mb-1.5 text-center tracking-tight font-display">
            Login Portal
          </DrawerTitle>
          <p className="text-xs text-[var(--muted)] text-center mb-6">
            Select your role to access management tools
          </p>
          <div className="flex flex-col gap-3.5">
            <Link
              href="/faculty/login"
              onClick={() => setIsOuterDrawerOpen(false)}
              className="bg-[var(--sub)] hover:border-[var(--muted)] border border-[var(--border)] p-4 rounded-[16px] flex items-center gap-4 transition-colors group"
            >
              <div className="h-10 w-10 rounded-[12px] bg-[var(--card)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5 text-[var(--fg)]" strokeWidth={2} />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-[var(--fg)]">
                  Login as Faculty
                </span>
                <span className="block text-xs text-[var(--muted)] mt-0.5">
                  Manage schedules and counselling hours
                </span>
              </div>
            </Link>

            <Link
              href="/crs"
              onClick={() => setIsOuterDrawerOpen(false)}
              className="bg-[var(--sub)] hover:border-[var(--muted)] border border-[var(--border)] p-4 rounded-[16px] flex items-center gap-4 transition-colors text-left w-full group"
            >
              <div className="h-10 w-10 rounded-[12px] bg-[var(--card)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[var(--fg)]" strokeWidth={2} />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-[var(--fg)]">
                  Login as CR
                </span>
                <span className="block text-xs text-[var(--muted)] mt-0.5">
                  Post class announcements and notices
                </span>
              </div>
            </Link>
          </div>
          <DrawerClose className="btn mt-5 w-full cursor-pointer">
            Cancel
          </DrawerClose>
        </DrawerContent>
      </Drawer>
    </>
  );
}
