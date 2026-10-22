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
      return (
        <Link 
          href="/faculty/dashboard"
          className={cn(
            "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
            pathname?.startsWith("/faculty") ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
          <span>{t('facultyPortal')}</span>
        </Link>
      );
    }
    
    if (crStatus === "approved") {
      return (
        <Link 
          href="/profile"
          className={cn(
            "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
            pathname === "/profile" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-primary" />
          <span>Profile</span>
        </Link>
      );
    }

    if (crStatus === "pending") {
      return (
        <button 
          onClick={() => setIsCRModalOpen(true)}
          className="px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted/50"
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-amber-500" />
          <span>Status</span>
        </button>
      );
    }

    return (
      <button 
        onClick={() => setIsOuterDrawerOpen(true)}
        className="px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted/50"
      >
        <UserCheck className="w-3.5 h-3.5 shrink-0" />
        <span>Login</span>
      </button>
    );
  };

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${minimalMode ? 'bg-background border-b border-border' : 'border-b border-border/40 bg-background/70 backdrop-blur-xl shadow-sm'}`}>
        {config.announcement ? (
          <div className="bg-primary px-4 py-1.5 text-center text-[11px] font-bold tracking-wider text-primary-foreground uppercase shadow-sm">
            {config.announcement}
          </div>
        ) : null}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-3 sm:px-4 gap-2">
          <Link href="/" className="group flex items-center gap-2 sm:gap-2.5 shrink-0 transition-transform hover:scale-[1.02]">
            <Image
              src={config.branding.logoUrl || "/favicon.ico"}
              alt={`${config.branding.university} logo`}
              width={40}
              height={40}
              priority
              className="h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 object-contain drop-shadow-sm transition-transform duration-300 group-hover:rotate-[-5deg]"
            />
            <span className="leading-tight shrink-0">
              <span className="block text-xs sm:text-sm font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                {config.branding.siteName}
              </span>
              <span className="block text-[9px] sm:text-[10px] lg:text-[11px] font-semibold tracking-wide text-foreground/70 uppercase">
                {config.branding.department}
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 mx-1 lg:mx-3 bg-muted/30 p-0.5 lg:p-1 rounded-full border border-border/50 shrink-0">
            <Link 
              href="/"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname === "/" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>{t('dashboard')}</span>
            </Link>
            
            <Link 
              href={routineHref}
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname?.startsWith("/routine") || pathname?.startsWith("/teacher/") ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              <span>{t('routine')}</span>
            </Link>

            <Link 
              href="/academic"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname === "/academic" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>Academic</span>
            </Link>

            <Link 
              href="/empty-rooms"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname === "/empty-rooms" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <Map className="w-3.5 h-3.5 shrink-0" />
              <span>{t('rooms')}</span>
            </Link>

            <Link 
              href="/community"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname === "/community" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#2ea6ff]" />
              <span>Community</span>
            </Link>

            <Link 
              href="/questionbank"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname?.startsWith("/questionbank") ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <FileQuestion className="w-3.5 h-3.5 shrink-0 text-primary" />
              <span>Q. Bank</span>
            </Link>

            <Link 
              href="/menu"
              className={cn(
                "px-2 lg:px-3.5 py-1 lg:py-1.5 rounded-full text-[11px] lg:text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 lg:gap-1.5 shrink-0",
                pathname === "/menu" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('menu')}</span>
            </Link>

            <div className="w-px h-4 lg:h-5 bg-border mx-0.5 lg:mx-1" />

            {renderDesktopLoginButton()}
          </nav>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <Bell className="h-5 w-5" />
              {activeBroadcasts.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-blue-500 ring-2 ring-background">
                </span>
              )}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <Settings className="h-5 w-5" />
            </button>
          </nav>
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
        <DrawerContent className="bg-[#1a1c23] border-none text-slate-100 p-6 max-w-sm mx-auto w-full outline-none">
          <DrawerTitle className="text-xl font-bold mb-4 text-center">Login Options</DrawerTitle>
          <div className="flex flex-col gap-3">
            <Link href="/faculty/login" onClick={() => setIsOuterDrawerOpen(false)} className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl flex items-center gap-3 transition-colors">
              <UserCheck className="w-5 h-5" />
              <span className="font-semibold">Login as Faculty</span>
            </Link>
            
            <button 
              onClick={() => {
                setIsOuterDrawerOpen(false);
                setTimeout(() => setIsCRModalOpen(true), 150);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-xl flex items-center gap-3 transition-colors text-left w-full"
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="font-semibold">Login as CR</span>
            </button>
          </div>
          <DrawerClose className="mt-4 p-3 w-full border border-slate-700 rounded-xl text-slate-300 font-medium hover:bg-slate-800 transition-colors">
            Cancel
          </DrawerClose>
        </DrawerContent>
      </Drawer>

      <CRAccessModal open={isCRModalOpen} onOpenChange={setIsCRModalOpen} />
    </>
  );
}
