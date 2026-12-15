"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAnalytics } from "@/lib/analytics";
import { useSiteConfig } from "@/lib/db";

const LETTERS = "DIUSync".split("");

export function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = ref.current;
    if (!w) return;
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vis = false, act = false, t0 = 0, raf = 0;
    const size = () => w.style.setProperty("--r", Math.max(110, w.offsetWidth * 0.17) + "px");
    const set = (x: number, y: number) => {
      w.style.setProperty("--x", x + "px");
      w.style.setProperty("--y", y + "px");
    };
    const move = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      act = true;
      set(e.clientX - r.left, e.clientY - r.top);
    };
    const leave = () => {
      act = false;
    };
    const tick = (ts: number) => {
      if (!vis) return;
      if (!act && !rm) {
        if (!t0) t0 = ts;
        const W = w.offsetWidth;
        set(-0.2 * W + (((ts - t0) / 7000) % 1) * 1.4 * W, w.offsetHeight * 0.45);
      }
      raf = requestAnimationFrame(tick);
    };
    size();
    if (rm) set(w.offsetWidth * 0.5, w.offsetHeight * 0.45);
    addEventListener("resize", size);
    w.addEventListener("pointermove", move);
    w.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(([e]) => {
      vis = e.isIntersecting;
      if (vis) {
        w.classList.add("in");
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      }
    }, { threshold: 0.2 });
    io.observe(w);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      w.removeEventListener("pointermove", move);
      w.removeEventListener("pointerleave", leave);
    };
  }, []);
  const row = (cls: string) => (
    <div className={cls}>
      {LETTERS.map((c, i) => (
        <span key={i} style={{ ["--i" as string]: i } as React.CSSProperties}>
          {c}
        </span>
      ))}
    </div>
  );
  return (
    <div ref={ref} className="wm" aria-hidden="true">
      {row("wl")}
      {row("wl hl")}
    </div>
  );
}


const format = (value: number) =>
  new Intl.NumberFormat("en-US").format(value || 0);

const FOOTER_GROUPS = [
  {
    title: "Academic",
    links: [
      { label: "Class routine", href: "/batches" },
      { label: "Question bank", href: "/questionbank" },
      { label: "Exam routine", href: "/exams" },
      { label: "Faculty directory", href: "/faculty" },
      { label: "Empty classrooms", href: "/empty-rooms" },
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
      { label: "Privacy policy", href: "/privacy-policy" },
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

export function SiteFooter({ showVisitorStats = true }: { showVisitorStats?: boolean }) {
  const { totalViews, todayViews, onlineNow, loading } = useAnalytics();
  const { config } = useSiteConfig();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showPlaceholder = !mounted || loading;

  return (
    <footer className="w-full flex flex-col items-center pt-6 pb-2">
      <div className="w">
        {/* Visit Stats */}
        {showVisitorStats && (
          <div className="vs">
            <span>
              <b>{showPlaceholder ? "..." : format(totalViews)}</b>
              Total visits
            </span>
            <span>
              <b>{showPlaceholder ? "..." : format(todayViews)}</b>
              Today
            </span>
            <span>
              <b>{showPlaceholder ? "..." : format(onlineNow)}</b>
              Online now
            </span>
          </div>
        )}

        {/* Brand Column + 4 Link Columns */}
        <div className="fg" id="fg">
          <div>
            <Link className="lg" href="/">
              <Image
                src="/icon-192x192.png"
                alt="DIU Sync Logo"
                width={28}
                height={28}
                unoptimized
                className="w-7 h-7 rounded-[7px] object-contain shrink-0"
              />
              <span>{config.branding?.siteName || "DIU Sync"}</span>
            </Link>
            <p>
              Class routine portal for every department of Daffodil International University.
            </p>
            <span style={{ fontSize: "13px", color: "var(--mut)" }}>
              Unofficial student platform
            </span>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h4>{group.title}</h4>
              <ul>
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Credits */}
        <div className="fb">
          <span>© Daffodil International University</span>
          <span>Developed by Mustakim Nur Salin</span>
        </div>

        {/* Wordmark */}
        <FooterWordmark />
      </div>
    </footer>
  );
}
