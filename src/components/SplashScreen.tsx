"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Geist_Mono } from "next/font/google";
import { useTheme } from "next-themes";
import "./SplashScreen.css";

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-ld-mono",
  display: "swap",
});

const STEPS: ReadonlyArray<readonly [number, string]> = [
  [0, "Starting up"],
  [25, "Loading routines"],
  [55, "Syncing notes and files"],
  [80, "Almost there"],
  [100, "Ready"],
];

const TIPS = [
  "Type 48_K to jump straight to a section routine",
  "Search any teacher by initials, like SD",
  "Find empty classrooms right now",
  "Browse past exam papers by course",
  "Calculate your CGPA on the DIU 4.00 scale",
] as const;

const DEPS = ["SWE", "CSE", "EEE", "FNB", "THM"] as const;
const MARQUEE_GROUPS = [0, 1, 2, 3] as const;

function WordChars({ text, offset }: { text: string; offset: number }) {
  return (
    <span className="diu-ld-w">
      {text.split("").map((char, idx) => (
        <span
          key={`${text}-${idx}`}
          className="diu-ld-c"
          style={{ "--i": idx + offset } as CSSProperties}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

export function SplashScreen({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipSwapping, setTipSwapping] = useState(false);

  const pctRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setMounted(true);

    const hasSeenSplash = sessionStorage.getItem("hasSeenSplash");
    if (hasSeenSplash) {
      setShowSplash(false);
      return;
    }

    document.documentElement.style.overflow = "hidden";

    let raf = 0;
    let t0 = 0;
    let lastFrame = 0;
    let targetVal = 0;
    let shown = 0;
    let finishing = false;
    let finished = false;
    let leaveTimer: ReturnType<typeof setTimeout> | undefined;
    let unmountTimer: ReturnType<typeof setTimeout> | undefined;
    let swapTimer: ReturnType<typeof setTimeout> | undefined;

    const finishTimer = setTimeout(() => {
      finishing = true;
    }, 2600);

    const tipInterval = setInterval(() => {
      setTipSwapping(true);
      swapTimer = setTimeout(() => {
        setTipIndex((prev) => prev + 1);
        setTipSwapping(false);
      }, 260);
    }, 2200);

    const paint = (progress: number) => {
      const rounded = Math.round(progress);
      if (pctRef.current) {
        pctRef.current.textContent = ("00" + rounded).slice(-3);
      }
      if (barRef.current) {
        barRef.current.style.width = `${progress}%`;
      }
      let nextStep = STEPS[0][1];
      for (const [threshold, label] of STEPS) {
        if (progress >= threshold) {
          nextStep = label;
        }
      }
      if (statusRef.current && statusRef.current.textContent !== nextStep) {
        statusRef.current.textContent = nextStep;
      }
    };

    const tick = (now: number) => {
      t0 = t0 || now;
      lastFrame = lastFrame || now;
      const elapsed = now - t0;
      const dt = Math.min(50, Math.max(4, now - lastFrame));
      lastFrame = now;

      if (!finishing) {
        targetVal = Math.max(
          targetVal,
          Math.min(92, 92 * (1 - Math.pow(1 - Math.min(1, elapsed / 2600), 2.2)))
        );
      } else {
        targetVal = 100;
      }

      const alpha = finishing ? 0.14 : 0.09;
      const normalizedAlpha = 1 - Math.pow(1 - alpha, dt / 16.667);
      shown += (targetVal - shown) * normalizedAlpha;
      if (Math.abs(targetVal - shown) < 0.2) {
        shown = targetVal;
      }

      paint(shown);

      if (finishing && shown >= 99.6 && !finished) {
        finished = true;
        shown = 100;
        paint(100);
        clearInterval(tipInterval);
        leaveTimer = setTimeout(() => {
          setIsLeaving(true);
          document.documentElement.style.overflow = "";
          document.dispatchEvent(new CustomEvent("diu:ready"));
          unmountTimer = setTimeout(() => {
            sessionStorage.setItem("hasSeenSplash", "true");
            setShowSplash(false);
          }, 850);
        }, 350);
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(finishTimer);
      clearInterval(tipInterval);
      if (swapTimer) clearTimeout(swapTimer);
      if (leaveTimer) clearTimeout(leaveTimer);
      if (unmountTimer) clearTimeout(unmountTimer);
      document.documentElement.style.overflow = "";
    };
  }, []);

  if (!mounted) return null;

  const themeAttr =
    resolvedTheme === "dark" ? "dark" : resolvedTheme === "light" ? "light" : undefined;

  return (
    <>
      {showSplash && (
        <div
          id="ld"
          role="status"
          aria-live="polite"
          aria-label="Loading DIU Sync"
          data-ld-theme={themeAttr}
          className={`diu-ld ${geistMono.variable}${isLeaving ? " out" : ""}`}
        >
          <div className="diu-ld-top">
            <span className="diu-ld-lg" aria-hidden="true">
              <img src="/icon-512x512.png" alt="" />
            </span>
            <small>Daffodil International University</small>
          </div>

          <div className="diu-ld-mid">
            <h1 className="diu-ld-wm" aria-label="DIU Sync">
              <WordChars text="DIU" offset={0} />
              <mark>
                <WordChars text="Sync" offset={4} />
              </mark>
            </h1>
            <p className="diu-ld-tag">Your academic hub</p>
            <p className="diu-ld-tip" aria-hidden="true">
              <b>Tip</b>
              <span className={tipSwapping ? "diu-ld-sw" : undefined}>
                {TIPS[tipIndex % TIPS.length]}
              </span>
            </p>
          </div>

          <div className="diu-ld-bot">
            <div className="diu-ld-mq" aria-hidden="true">
              <div className="diu-ld-mq-track">
                {MARQUEE_GROUPS.map((group) =>
                  DEPS.map((dep, idx) => (
                    <Fragment key={`${group}-${dep}`}>
                      <span className={idx % 2 === 1 ? "diu-ld-a" : undefined}>{dep}</span>
                      <span className="diu-ld-a">&bull;</span>
                    </Fragment>
                  ))
                )}
              </div>
            </div>

            <div className="diu-ld-row">
              <div className="diu-ld-st">
                <i aria-hidden="true" />
                <span ref={statusRef}>Starting up</span>
              </div>
              <div ref={pctRef} className="diu-ld-pct" aria-hidden="true">
                000
              </div>
            </div>

            <div className="diu-ld-bar" aria-hidden="true">
              <i ref={barRef} />
            </div>
          </div>
        </div>
      )}

      <div className="w-full min-h-screen flex flex-col">{children}</div>
    </>
  );
}
