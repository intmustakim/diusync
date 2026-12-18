"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMenuSheet } from "@/context/menu-sheet-context";
import { cn } from "@/lib/utils";

interface MenuGroup {
  title: string;
  links: { label: string; href: string; external?: boolean }[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    title: "Academic",
    links: [
      { label: "Class routine", href: "/batches" },
      { label: "Question bank", href: "/questionbank" },
      { label: "Exam routine", href: "/exams" },
      { label: "Cover page studio", href: "/coverpage" },
      { label: "Faculty directory", href: "/faculty" },
      { label: "Empty classrooms", href: "/empty-rooms" },
      { label: "Tuition & waiver calculator", href: "/tuition-calculator" },
      { label: "Marks & retake simulator", href: "/grade-predictor" },
      { label: "DSC campus map & rooms", href: "/campus-map" },
      { label: "Custom routine maker", href: "/custom-routine" },
      { label: "Routine matcher", href: "/routine-matcher" },
      { label: "Promotion & advertise", href: "/promotion" },
    ],
  },
  {
    title: "Campus services",
    links: [
      { label: "Blood donor network", href: "/blood-donors" },
      { label: "CR information", href: "/cr-info" },
      { label: "Campus transport", href: "/transport" },
      { label: "Notice board", href: "/academic" },
      { label: "Hand notes", href: "/handnotes" },
      { label: "Notes", href: "/notes" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "About DIUSync", href: "/about" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Report a problem", href: "/bug" },
      { label: "Terms of service", href: "/terms" },
      { label: "Cookie policy", href: "/cookies" },
      { label: "DMCA & copyright", href: "/dmca" },
    ],
  },
  {
    title: "Connect",
    links: [
      { label: "Help & contact", href: "/contact" },
      { label: "Contributor", href: "/contributor" },
      { label: "Support & feedback", href: "/feedback" },
      { label: "GitHub", href: "https://github.com/mustakim-error/diusync", external: true },
      { label: "Telegram community", href: "https://t.me/diusync", external: true },
      { label: "Facebook page", href: "https://facebook.com/diusync", external: true },
    ],
  },
];

export function MenuSheet() {
  const { isOpen, close } = useMenuSheet();
  const pathname = usePathname();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen, close]);

  if (pathname?.startsWith("/main") || pathname?.startsWith("/control-room")) {
    return null;
  }

  if (!isOpen) return null;

  return (
    <div
      id="sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className={cn(
        "on fixed left-0 right-0 z-40 bg-background overflow-auto border-b border-[var(--border)] shadow-2xl",
        "top-[calc(57px+env(safe-area-inset-top,0px))] bottom-0",
        "py-7 pb-24 md:pb-10"
      )}
      style={{ display: "block", backgroundColor: "var(--bg)" }}
      onClick={(e) => {
        // If clicking outside the inner content, close
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="w">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-7">
          {MENU_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="text-[13px] font-semibold text-[var(--fg)] mb-2.5">
                {group.title}
              </h4>
              <ul className="p-0 m-0 list-none space-y-0.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={close}
                        className="block py-1 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={close}
                        className="block py-1 text-[14px] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
