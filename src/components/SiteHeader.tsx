"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Bell, Settings, LayoutGrid, CalendarClock, Map, Settings2, UserCheck, LayoutDashboard } from "lucide-react";
import { useSiteConfig, useBroadcasts } from "@/lib/db";
import { usePreferences } from "@/lib/preferences";
import { useLanguage } from "@/lib/i18n/context";
import { usePersonalization } from "@/hooks/use-personalization";
import { NotificationsDrawer } from "./NotificationsDrawer";
import { SettingsDrawer } from "./SettingsDrawer";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { config } = useSiteConfig();
  const { broadcasts } = useBroadcasts();
  const { minimalMode } = usePreferences();
  const { t } = useLanguage();
  const { savedRoutine, savedTeacher } = usePersonalization();
  const pathname = usePathname();
  
  const activeBroadcasts = broadcasts.filter(b => b.active);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const routineHref = savedRoutine 
    ? `/routine/my-routine`
    : savedTeacher
      ? `/teacher/${encodeURIComponent(savedTeacher.department || "all")}/${encodeURIComponent(savedTeacher.initials)}`
      : "/batches";

  const facultyHref = savedTeacher ? "/faculty/dashboard" : "/faculty/login";

  return (
    <>
      <header className={`sticky top-0 z-40 transition-all duration-300 ${minimalMode ? 'bg-background border-b border-border' : 'border-b border-border/40 bg-background/70 backdrop-blur-xl shadow-sm'}`}>
        {config.announcement ? (
          <div className="bg-primary px-4 py-1.5 text-center text-[11px] font-bold tracking-wider text-primary-foreground uppercase shadow-sm">
            {config.announcement}
          </div>
        ) : null}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="group flex items-center gap-3 transition-transform hover:scale-[1.02]">
            <img
              suppressHydrationWarning
              src={config.branding.logoUrl || "/favicon.ico"}
              alt={`${config.branding.university} logo`}
              className="h-10 w-10 object-contain drop-shadow-sm transition-transform duration-300 group-hover:rotate-[-5deg]"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
              }}
            />
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                {config.branding.siteName}
              </span>
              <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase opacity-80">
                {config.branding.department}
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 mx-4 bg-muted/30 p-1 rounded-full border border-border/50">
            <Link 
              href="/"
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2",
                pathname === "/" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{t('dashboard')}</span>
            </Link>
            
            <Link 
              href={routineHref}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2",
                pathname?.startsWith("/routine") || pathname?.startsWith("/teacher/") ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <CalendarClock className="w-4 h-4" />
              <span>{t('routine')}</span>
            </Link>

            <Link 
              href="/empty-rooms"
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2",
                pathname === "/empty-rooms" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <Map className="w-4 h-4" />
              <span>{t('rooms')}</span>
            </Link>

            <Link 
              href="/menu"
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2",
                pathname === "/menu" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <Settings2 className="w-4 h-4" />
              <span>{t('menu')}</span>
            </Link>

            <div className="w-px h-6 bg-border mx-1" />

            <Link 
              href={facultyHref}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2",
                pathname?.startsWith("/faculty") ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              {savedTeacher ? <LayoutDashboard className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
              <span>{savedTeacher ? t('facultyPortal') : t('facultyLogin')}</span>
            </Link>
          </nav>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setNotificationsOpen(true)}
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
    </>
  );
}
