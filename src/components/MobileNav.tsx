"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useMenuSheet } from "@/context/menu-sheet-context";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const { savedRoutine, savedTeacher } = usePersonalization();
  const { isOpen: isMenuOpen, close: closeMenu } = useMenuSheet();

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
  const isHomeActive = pathname === "/" || pathname === "/exams";
  const isMenuActive = pathname === "/menu" || pathname?.startsWith("/menu");

  if (
    (pathname?.startsWith("/notes/") && pathname !== "/notes") ||
    pathname?.startsWith("/handnotes/note/") ||
    pathname?.startsWith("/main/system") ||
    pathname?.startsWith("/control-room") ||
    pathname?.startsWith("/questionbank/")
  ) {
    return null;
  }

  return (
    <nav className="tb" aria-label="Quick navigation">
      <Link href="/" prefetch={false} className={cn(isHomeActive && "on")}>
        <svg className="i" viewBox="0 0 24 24">
          <path d="M3 11 12 3l9 8M5 10v10h14V10" />
        </svg>
        <span>Home</span>
      </Link>

      <Link href={routineHref} prefetch={false} className={cn(isRoutineActive && "on")}>
        <svg className="i" viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span>Routine</span>
      </Link>

      <Link href="/academic" prefetch={false} className={cn(isAcademicActive && "on")}>
        <svg className="i" viewBox="0 0 24 24">
          <path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" />
        </svg>
        <span>Academic</span>
      </Link>

      <Link href="/empty-rooms" prefetch={false} className={cn(isRoomsActive && "on")}>
        <svg className="i" viewBox="0 0 24 24">
          <path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" />
        </svg>
        <span>Rooms</span>
      </Link>

      <Link
        href="/menu"
        prefetch={false}
        className={cn(isMenuActive && "on")}
        onClick={() => {
          if (isMenuOpen) closeMenu();
        }}
      >
        <svg className="i" viewBox="0 0 24 24">
          <path d="M4 7h16M4 17h16" />
        </svg>
        <span>Menu</span>
      </Link>
    </nav>
  );
}
