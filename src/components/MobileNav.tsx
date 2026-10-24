"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, CalendarClock, GraduationCap, Map, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePersonalization } from "@/hooks/use-personalization";
import { useLanguage } from "@/lib/i18n/context";

export function MobileNav() {
  const pathname = usePathname();
  const { savedRoutine, savedTeacher } = usePersonalization();
  const { t } = useLanguage();

  const routineHref = savedRoutine 
    ? `/routine/my-routine`
    : savedTeacher
      ? `/teacher/${encodeURIComponent(savedTeacher.department || "all")}/${encodeURIComponent(savedTeacher.initials)}`
      : "/batches";

  const navItems = [
    { 
      name: t('dashboard') || "Home", 
      href: "/", 
      icon: LayoutGrid, 
      isActive: pathname === "/" || pathname === "/exams" 
    },
    { 
      name: t('routine') || "Routine", 
      href: routineHref, 
      icon: CalendarClock, 
      isActive: pathname?.startsWith("/routine") || pathname?.startsWith("/teacher/") || pathname === "/batches" || pathname?.startsWith("/exams/") || pathname?.startsWith("/exam/")
    },
    { 
      name: "Academic", 
      href: "/academic", 
      icon: GraduationCap, 
      isActive: pathname === "/academic" || pathname?.startsWith("/academic/")
    },
    { 
      name: t('rooms') || "Rooms", 
      href: "/empty-rooms", 
      icon: Map, 
      isActive: pathname === "/empty-rooms" || pathname?.startsWith("/empty-rooms/")
    },
    { 
      name: t('menu') || "Menu", 
      href: "/menu", 
      icon: Settings2, 
      isActive: pathname === "/menu" || pathname?.startsWith("/menu/")
    },
  ];

  if (
    pathname?.startsWith("/notes") || 
    pathname?.startsWith("/main/system") || 
    pathname?.startsWith("/control-room") || 
    pathname?.startsWith("/questionbank/")
  ) {
    return null;
  }

  return (
    <div className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 pb-safe w-auto max-w-[340px] pointer-events-none select-none">
      <nav 
        aria-label="Mobile Navigation"
        className="pointer-events-auto flex h-[58px] items-center justify-between px-3 gap-1 rounded-full border border-black/10 dark:border-white/10 bg-background/80 dark:bg-[#0c1017]/85 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.7)] ring-1 ring-black/5 dark:ring-white/5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          
          return (
            <Link
              key={item.name}
              href={item.href}
              aria-label={item.name}
              title={item.name}
              className={cn(
                "relative flex items-center justify-center h-11 w-11 rounded-full transition-all duration-200 active:scale-85",
                active 
                  ? "text-primary bg-primary/10 dark:bg-primary/15 shadow-xs" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 dark:hover:bg-white/5"
              )}
            >
              {active && (
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-[3px] rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
              )}
              <Icon 
                className={cn(
                  "transition-all duration-200", 
                  active 
                    ? "h-[22px] w-[22px] scale-105 drop-shadow-[0_0_8px_rgba(var(--primary),0.35)]" 
                    : "h-5 w-5 opacity-75"
                )} 
                strokeWidth={active ? 2.4 : 1.9} 
              />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
