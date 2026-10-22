"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, CalendarClock, BookOpenText, Map, Settings2, GraduationCap } from "lucide-react";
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
    { name: t('dashboard'), href: "/", icon: LayoutGrid },
    { name: t('routine'), href: routineHref, icon: CalendarClock },
    { name: "Academic", href: "/academic", icon: GraduationCap },
    { name: t('rooms'), href: "/empty-rooms", icon: Map },
  ];

  if (pathname.startsWith("/notes") || pathname.startsWith("/main/system") || pathname.startsWith("/control-room") || pathname.startsWith("/community") || pathname.startsWith("/questionbank/")) {
    return null;
  }

  return (
    <>
      <div className="md:hidden fixed bottom-[14px] left-1/2 -translate-x-1/2 z-40 pb-safe w-full max-w-[320px]">
        <div className="flex h-[60px] w-full items-center justify-between px-6 rounded-[30px] border border-black/5 dark:border-white/10 bg-background/80 dark:bg-[#121214]/80 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-label={item.name}
                className={cn(
                  "relative flex flex-col items-center justify-center h-full transition-all duration-300",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <div className="relative flex flex-col items-center justify-center">
                  <Icon className={cn("transition-all duration-300", isActive ? "h-6 w-6" : "h-[22px] w-[22px] opacity-80")} strokeWidth={isActive ? 2.5 : 2} />
                  {isActive && (
                    <span className="absolute -bottom-2.5 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                  )}
                </div>
              </Link>
            );
          })}
          
          <Link
            href="/menu"
            aria-label="Menu"
            className={cn(
              "relative flex flex-col items-center justify-center h-full transition-all duration-300",
              pathname === "/menu" ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div className="relative flex flex-col items-center justify-center">
              <Settings2 className={cn("transition-all duration-300", pathname === "/menu" ? "h-6 w-6" : "h-[22px] w-[22px] opacity-80")} strokeWidth={pathname === "/menu" ? 2.5 : 2} />
              {pathname === "/menu" && (
                <span className="absolute -bottom-2.5 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
              )}
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
