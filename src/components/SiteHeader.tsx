"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Bell, Settings, LayoutGrid, CalendarClock, Map, Settings2, UserCheck, LayoutDashboard, MessageSquare, FileQuestion } from "lucide-react";
import Image from "next/image";
import { useSiteConfig, useBroadcasts } from "@/lib/db";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";
import { usePersonalization } from "@/hooks/use-personalization";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { SettingsDrawer } from "./SettingsDrawer";
import { cn } from "@/lib/utils";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue } from "firebase/database";
import { 
  Drawer, 
  DrawerContent, 
  DrawerTitle, 
  DrawerClose
} from "@/components/ui/drawer";
import { CRAccessModal } from "@/components/academic/CRAccessModal";
import { ShieldCheck } from "lucide-react";

export function SiteHeader() {
  const { config } = useSiteConfig();
  const { broadcasts } = useBroadcasts();
  const { minimalMode } = usePreferences();
  const { t } = useLanguage();
  const { savedRoutine, savedTeacher, facultyTeacherId } = usePersonalization();
  const pathname = usePathname();
  
  const activeBroadcasts = broadcasts.filter(b => b.active);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [crStatus, setCrStatus] = useState<"none" | "pending" | "approved">("none");
  const [isOuterDrawerOpen, setIsOuterDrawerOpen] = useState(false);
  const [isCRModalOpen, setIsCRModalOpen] = useState(false);

  useEffect(() => {
    let unsubscribeDb: () => void;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const requestsRef = ref(db, 'crRequests');
        unsubscribeDb = onValue(requestsRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const reqs = Object.values(data) as any[];
            const myReq = reqs.find((r) => r.userEmail === user.email);
            if (myReq) {
              setCrStatus(myReq.status);
            } else {
              setCrStatus("none");
            }
          }
        });
      } else {
        setCrStatus("none");
      }
    });
    return () => {
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
    };
  }, []);

  const routineHref = savedRoutine 
    ? `/routine/my-routine`
    : savedTeacher
      ? `/teacher/${encodeURIComponent(savedTeacher.department || "all")}/${encodeURIComponent(savedTeacher.initials)}`
      : "/batches";

  const renderDesktopLoginButton = () => {
    if (facultyTeacherId) {
      const isActive = pathname?.startsWith("/faculty");
      return (
        <Link 
          href="/faculty/dashboard"
          className={cn(
            "px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none shadow-xs active:scale-95",
            isActive
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20"
          )}
        >
          <LayoutDashboard className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>{t('facultyPortal')}</span>
        </Link>
      );
    }
    
    if (crStatus === "approved") {
      const isActive = pathname === "/profile";
      return (
        <Link 
          href="/profile"
          className={cn(
            "px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none shadow-xs active:scale-95",
            isActive
              ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 font-bold"
              : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20"
          )}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-indigo-500" strokeWidth={2} />
          <span>Profile</span>
        </Link>
      );
    }

    if (crStatus === "pending") {
      return (
        <button 
          onClick={() => setIsCRModalOpen(true)}
          className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 shadow-xs active:scale-95"
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-amber-500" strokeWidth={2} />
          <span>Status</span>
        </button>
      );
    }

    return (
      <button 
        onClick={() => setIsOuterDrawerOpen(true)}
        className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none bg-primary/10 hover:bg-primary/20 text-primary dark:bg-primary/15 dark:hover:bg-primary/25 border border-primary/25 hover:border-primary/40 shadow-xs active:scale-95"
      >
        <UserCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>Login</span>
      </button>
    );
  };

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${minimalMode ? 'bg-background border-b border-border' : 'border-b border-border/50 bg-background/80 dark:bg-[#0c1017]/80 backdrop-blur-2xl shadow-xs supports-[backdrop-filter]:bg-background/65'}`}>
        {config.announcement ? (
          <div className="bg-primary px-4 py-1.5 text-center text-[11px] font-bold tracking-wider text-primary-foreground uppercase shadow-xs">
            {config.announcement}
          </div>
        ) : null}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4">
          {/* Logo & University Brand */}
          <Link href="/" className="group flex items-center gap-2.5 sm:gap-3 shrink-0 select-none">
            <div className="relative flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-primary/10 via-background to-primary/5 dark:from-white/10 dark:via-white/[0.03] dark:to-transparent border border-border/70 dark:border-white/10 p-1.5 shadow-xs transition-all duration-300 group-hover:scale-105 group-hover:border-primary/40 group-hover:shadow-[0_0_15px_rgba(var(--primary),0.15)]">
              <Image
                src={config.branding.logoUrl || "/favicon.ico"}
                alt={`${config.branding.university} logo`}
                width={36}
                height={36}
                priority
                className="h-full w-full object-contain drop-shadow-xs transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-xs sm:text-sm font-extrabold tracking-tight text-foreground transition-colors group-hover:text-primary">
                {config.branding.siteName}
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" />
                {config.branding.department || "All Departments"}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation - Ultra-minimal Floating Capsule */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 bg-muted/40 dark:bg-card/40 p-1 rounded-full border border-border/70 dark:border-white/10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] backdrop-blur-md shrink-0">
            <Link 
              href="/"
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname === "/" 
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <LayoutGrid className={cn("w-3.5 h-3.5 shrink-0 transition-colors", pathname === "/" ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>{t('dashboard')}</span>
            </Link>
            
            <Link 
              href={routineHref}
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname?.startsWith("/routine") || pathname?.startsWith("/teacher/")
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <CalendarClock className={cn("w-3.5 h-3.5 shrink-0 transition-colors", (pathname?.startsWith("/routine") || pathname?.startsWith("/teacher/")) ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>{t('routine')}</span>
            </Link>

            <Link 
              href="/academic"
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname === "/academic" 
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <GraduationCap className={cn("w-3.5 h-3.5 shrink-0 transition-colors", pathname === "/academic" ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>Academic</span>
            </Link>

            <Link 
              href="/empty-rooms"
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname === "/empty-rooms" 
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <Map className={cn("w-3.5 h-3.5 shrink-0 transition-colors", pathname === "/empty-rooms" ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>{t('rooms')}</span>
            </Link>

            <Link 
              href="/questionbank"
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname?.startsWith("/questionbank") 
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <FileQuestion className={cn("w-3.5 h-3.5 shrink-0 transition-colors", pathname?.startsWith("/questionbank") ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>Q. Bank</span>
            </Link>

            <Link 
              href="/menu"
              className={cn(
                "px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] transition-all duration-200 flex items-center gap-1.5 shrink-0 select-none",
                pathname === "/menu" 
                  ? "bg-background dark:bg-white/[0.09] text-foreground dark:text-white font-bold shadow-xs border border-border/70 dark:border-white/10" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/60 dark:hover:bg-white/[0.04] font-medium"
              )}
            >
              <Settings2 className={cn("w-3.5 h-3.5 shrink-0 transition-colors", pathname === "/menu" ? "text-primary" : "opacity-80")} strokeWidth={2} />
              <span>{t('menu')}</span>
            </Link>

            <div className="w-px h-4 bg-border/80 dark:bg-white/15 mx-0.5 lg:mx-1 shrink-0" />

            {renderDesktopLoginButton()}
          </nav>

          {/* Right Action Icons Cluster */}
          <div className="flex items-center gap-1 bg-muted/40 dark:bg-card/40 p-1 rounded-full border border-border/70 dark:border-white/10 shadow-xs backdrop-blur-md shrink-0">
            <button
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-background/80 dark:hover:bg-white/10 transition-all active:scale-95"
            >
              <Bell className="h-4 w-4" strokeWidth={2} />
              {activeBroadcasts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500 ring-2 ring-background"></span>
                </span>
              )}
            </button>
            <div className="w-px h-3.5 bg-border/80 dark:bg-white/15 shrink-0" />
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-background/80 dark:hover:bg-white/10 transition-all active:scale-95 active:rotate-45 duration-300"
            >
              <Settings className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>
      
      <NotificationsDrawer 
        isOpen={notificationsOpen} 
        onClose={() => setNotificationsOpen(false)} 
      />
      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Modals outside conditional render tree */}
      <Drawer open={isOuterDrawerOpen} onOpenChange={setIsOuterDrawerOpen}>
        <DrawerContent className="bg-card border-t border-border/70 text-foreground p-6 max-w-sm mx-auto w-full outline-none rounded-t-3xl shadow-2xl">
          <DrawerTitle className="text-lg font-extrabold mb-1 text-center tracking-tight">Login Portal</DrawerTitle>
          <p className="text-xs text-muted-foreground text-center mb-5">Select your role to continue</p>
          <div className="flex flex-col gap-3">
            <Link 
              href="/faculty/login" 
              onClick={() => setIsOuterDrawerOpen(false)} 
              className="bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 p-3.5 rounded-2xl flex items-center gap-3.5 transition-all shadow-xs active:scale-[0.98]"
            >
              <div className="h-9 w-9 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5 text-primary" strokeWidth={2.2} />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-foreground">Login as Faculty</span>
                <span className="block text-[11px] text-muted-foreground">Manage schedules and classes</span>
              </div>
            </Link>
            
            <button 
              onClick={() => {
                setIsOuterDrawerOpen(false);
                setTimeout(() => setIsCRModalOpen(true), 150);
              }}
              className="bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 p-3.5 rounded-2xl flex items-center gap-3.5 transition-all text-left w-full shadow-xs active:scale-[0.98]"
            >
              <div className="h-9 w-9 rounded-xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-indigo-500" strokeWidth={2.2} />
              </div>
              <div className="text-left">
                <span className="block text-sm font-bold text-foreground">Login as CR</span>
                <span className="block text-[11px] text-muted-foreground">Post class announcements and notices</span>
              </div>
            </button>
          </div>
          <DrawerClose className="mt-4 p-2.5 w-full border border-border/80 rounded-2xl text-muted-foreground font-semibold text-xs hover:bg-muted hover:text-foreground transition-colors">
            Cancel
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      <CRAccessModal open={isCRModalOpen} onOpenChange={setIsCRModalOpen} />
    </>
  );
}
