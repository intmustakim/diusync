"use client";

import { useEffect, useRef, useState } from "react";

/** Ease-out cubic count-up for hero stat numerals (respects reduced motion). */
export function StatCount({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const elRef = useRef<HTMLElement>(null);
  const lastRenderedRef = useRef<number | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const rm =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) {
      lastRenderedRef.current = value;
      setDisplay(value);
      return;
    }

    const from = lastRenderedRef.current ?? 0;
    let rafId = 0;

    const run = () => {
      let t0: number | null = null;
      const step = (t: number) => {
        if (t0 === null) t0 = t;
        const p = Math.min(1, (t - t0) / 900);
        const eased = 1 - Math.pow(1 - p, 3);
        const nextVal = Math.round(from + (value - from) * eased);
        lastRenderedRef.current = nextVal;
        setDisplay(nextVal);
        if (p < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          lastRenderedRef.current = value;
        }
      };
      rafId = requestAnimationFrame(step);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      run();
      return () => cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [value]);

  return <b ref={elRef}>{display}</b>;
}

