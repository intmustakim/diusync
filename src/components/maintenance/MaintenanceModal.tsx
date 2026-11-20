"use client";

import React, { useEffect, useState, useRef } from "react";
import "./maintenance-modal.css";

export interface MaintenanceModalProps {
  open?: boolean;
  title?: string;
  message?: string;
  timerEndsAt?: number | null;
  isFestival?: boolean;
  telegramUrl?: string;
  facebookUrl?: string;
  logoUrl?: string;
  onTimerEnd?: () => void;
  showScrim?: boolean;
  lockScroll?: boolean;
}

export function MaintenanceModal({
  open = true,
  title = "We're upgrading <em>DIU Sync.</em>",
  message = "We are fixing a few critical bugs and building a fresh new design. The site will be back very soon. Thank you for your patience.",
  timerEndsAt,
  isFestival = false,
  telegramUrl = "https://t.me/diusync",
  facebookUrl = "https://facebook.com/diusync",
  logoUrl = "/icon-192x192.png",
  onTimerEnd,
  showScrim = true,
  lockScroll = true,
}: MaintenanceModalProps) {
  const [mounted, setMounted] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [digits, setDigits] = useState<{
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  }>({
    days: "--",
    hours: "--",
    minutes: "--",
    seconds: "--",
  });
  const prevDigits = useRef(digits);
  const [tickingKey, setTickingKey] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when modal is active
  useEffect(() => {
    if (!mounted || !open || !lockScroll) return;
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    
    // Account for scrollbar jump
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [mounted, open, lockScroll]);

  // Countdown timer calculation
  useEffect(() => {
    if (!timerEndsAt) {
      setIsEnded(false);
      return;
    }

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    const updateTimer = () => {
      const now = Date.now();
      const difference = timerEndsAt - now;

      if (difference <= 0) {
        setIsEnded(true);
        if (onTimerEnd) onTimerEnd();
        return;
      }

      setIsEnded(false);
      const days = String(Math.floor(difference / 864e5));
      const hours = pad(Math.floor((difference % 864e5) / 36e5));
      const minutes = pad(Math.floor((difference % 36e5) / 6e4));
      const seconds = pad(Math.floor((difference % 6e4) / 1e3));

      const newDigits = { days, hours, minutes, seconds };
      
      const newTicks: Record<string, boolean> = {};
      if (prevDigits.current.seconds !== seconds) newTicks.seconds = true;
      if (prevDigits.current.minutes !== minutes) newTicks.minutes = true;
      if (prevDigits.current.hours !== hours) newTicks.hours = true;
      if (prevDigits.current.days !== days) newTicks.days = true;

      setTickingKey(newTicks);
      prevDigits.current = newDigits;
      setDigits(newDigits);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [timerEndsAt, onTimerEnd]);

  if (!mounted) return null;

  const isBengali = /[\u0980-\u09FF]/.test(title + message);

  // Render title with accent tag if available
  const renderFormattedTitle = () => {
    if (!title) {
      return (
        <>
          We&rsquo;re upgrading <em>DIU&nbsp;Sync.</em>
        </>
      );
    }
    if (title.includes("<em>") || title.includes("</em>")) {
      return <span dangerouslySetInnerHTML={{ __html: title }} />;
    }
    // Automatically accent DIU Sync if present
    const match = title.match(/^(.*?)(DIU\s*Sync.*)?$/i);
    if (match && match[2]) {
      return (
        <>
          {match[1]}
          <em>{match[2]}</em>
        </>
      );
    }
    return title;
  };

  const handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <>
      {/* Scrim Overlay */}
      {showScrim && (
        <div
          className={`diu-maint-scrim ${open ? "on" : ""}`}
          aria-hidden={!open}
        />
      )}

      {/* Maintenance Modal matching 1:1 Reference */}
      <section
        className={`diu-maint-modal ${open ? "on" : ""} ${isFestival ? "fs" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="diu-maint-title"
      >
        {/* Header Row: Logo & Chip */}
        <div className="diu-maint-row">
          <div className="diu-maint-logo" title="DIU Sync">
            <img
              src={logoUrl || "/icon-192x192.png"}
              alt="DIU Sync Logo"
              width={42}
              height={42}
              className="diu-maint-logo-img"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fallback = e.currentTarget.parentElement?.querySelector(
                  ".diu-maint-logo-fallback"
                );
                if (fallback) (fallback as HTMLElement).style.display = "grid";
              }}
            />
            <span className="diu-maint-logo-fallback" style={{ display: "none" }}>
              D
            </span>
          </div>
          <span className="diu-maint-chip">
            <i />
            {isFestival ? "Festival greeting" : "Under maintenance"}
          </span>
        </div>

        {/* Heading */}
        <h2
          id="diu-maint-title"
          className={`diu-maint-h2 ${isBengali ? "bn" : ""}`}
        >
          {renderFormattedTitle()}
        </h2>

        {/* Subtitle / Message */}
        <p className={`diu-maint-sub diu-maint-mut ${isBengali ? "bn" : ""}`}>
          {message}
        </p>

        {/* Countdown Grid (if timer is active and not ended) */}
        {timerEndsAt && !isEnded && (
          <div className="diu-maint-cdw">
            <p className="diu-maint-cdh diu-maint-mut">Back online in</p>
            <div className="diu-maint-cd">
              {/* Days */}
              <div className="diu-maint-u">
                <b key={`d-${digits.days}`} className={tickingKey.days ? "tk" : ""}>
                  {digits.days}
                </b>
                <span>Days</span>
              </div>

              {/* Hours */}
              <div className="diu-maint-u">
                <b key={`h-${digits.hours}`} className={tickingKey.hours ? "tk" : ""}>
                  {digits.hours}
                </b>
                <span>Hours</span>
              </div>

              {/* Minutes */}
              <div className="diu-maint-u">
                <b key={`m-${digits.minutes}`} className={tickingKey.minutes ? "tk" : ""}>
                  {digits.minutes}
                </b>
                <span>Minutes</span>
              </div>

              {/* Seconds */}
              <div className="diu-maint-u">
                <b key={`s-${digits.seconds}`} className={tickingKey.seconds ? "tk" : ""}>
                  {digits.seconds}
                </b>
                <span>Seconds</span>
              </div>
            </div>
          </div>
        )}

        {/* Reload button when timer completes */}
        {timerEndsAt && isEnded && (
          <div className="diu-maint-bk">
            <button type="button" onClick={handleReload}>
              We&rsquo;re back. Reload DIU Sync
            </button>
          </div>
        )}

        {/* Social Links Row */}
        <div className="diu-maint-lk">
          <a
            href={telegramUrl || "https://t.me/diusync"}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg className="diu-maint-i" viewBox="0 0 24 24">
              <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />
            </svg>
            Telegram
          </a>
          <a
            href={facebookUrl || "https://facebook.com/diusync"}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg className="diu-maint-i" viewBox="0 0 24 24">
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
            Facebook
          </a>
        </div>
      </section>
    </>
  );
}

