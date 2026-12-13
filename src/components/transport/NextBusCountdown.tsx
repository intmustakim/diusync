"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bus, Clock, MapPin, ArrowLeftRight, ChevronDown } from "lucide-react";
import type { Route } from "./RouteDetails";

interface NextBusCountdownProps {
  regularRoutes: Route[];
  shuttleRoutes: Route[];
  fridayRoutes: Route[];
  formatTime: (timeStr: string) => string;
}

const STORAGE_KEY = "diusync_transport_fav_route_v2";

function formatCleanRouteOption(name: string): string {
  return name
    .replace(/^(?:Shuttle|Friday Schedule)\s*:\s*/i, "")
    .replace(/\s*<>\s*/g, " ↔ ")
    .replace(/\s*>\s*/g, " → ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3].toUpperCase();
    if (period === "PM" && h < 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }

  const parts = trimmed.split(":");
  const h = parseInt(parts[0] || "", 10);
  const m = parseInt(parts[1] || "0", 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86400);
  const hrs = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (days > 0) {
    return `${days}d ${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export function NextBusCountdown({
  regularRoutes,
  shuttleRoutes,
  fridayRoutes,
  formatTime,
}: NextBusCountdownProps) {
  const allRoutes = useMemo(() => {
    return [
      ...regularRoutes.map((r) => ({ ...r, _group: "Regular", _key: `Regular:${r.id}` })),
      ...shuttleRoutes.map((r) => ({ ...r, _group: "Shuttle", _key: `Shuttle:${r.id}` })),
      ...fridayRoutes.map((r) => ({ ...r, _group: "Friday", _key: `Friday:${r.id}` })),
    ];
  }, [regularRoutes, shuttleRoutes, fridayRoutes]);

  const [selectedKey, setSelectedKey] = useState<string>(() => allRoutes[0]?._key ?? "");
  const [direction, setDirection] = useState<"from_home" | "from_campus">("from_home");
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && allRoutes.some((r) => r._key === saved)) {
        setSelectedKey(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [allRoutes]);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedRoute = useMemo(() => {
    return allRoutes.find((r) => r._key === selectedKey) || allRoutes[0] || null;
  }, [allRoutes, selectedKey]);

  const handleSelectRoute = (key: string) => {
    setSelectedKey(key);
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {
      // Ignore storage errors
    }
  };

  const scheduleInfo = useMemo(() => {
    if (!selectedRoute || nowMs === null) return null;
    const list =
      direction === "from_home"
        ? selectedRoute.schedules?.from_home || []
        : selectedRoute.schedules?.from_campus || [];

    const parsed = list
      .map((s) => {
        const mins = parseMinutes(s.time);
        return mins !== null ? { ...s, mins, secOfDay: mins * 60 } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.secOfDay - b.secOfDay);

    if (parsed.length === 0) {
      return {
        isOffToday: false,
        nextBus: null,
        upcoming: [],
        daysAhead: 0,
        nextDayName: "",
        diffSeconds: 0,
      };
    }

    const now = new Date(nowMs);
    const currentSecondsOfDay =
      now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const isFridayGroup = selectedRoute._group === "Friday";

    const isDayActive = (weekdayLower: string) =>
      isFridayGroup ? weekdayLower === "friday" : weekdayLower !== "friday";

    const todayName = now.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
    const isOffToday = !isDayActive(todayName);

    // Search today (offset 0) up to 7 days ahead for the next active departure
    for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
      const targetDate = new Date(now);
      targetDate.setDate(now.getDate() + dayOffset);
      const targetDayLower = targetDate
        .toLocaleDateString("en-US", { weekday: "long" })
        .toLowerCase();

      if (!isDayActive(targetDayLower)) continue;

      const activeForDay = parsed.filter((s) => {
        if (dayOffset === 0) return s.secOfDay > currentSecondsOfDay;
        return true;
      });

      if (activeForDay.length > 0) {
        const nextBus = activeForDay[0];
        const diffSeconds =
          dayOffset === 0
            ? nextBus.secOfDay - currentSecondsOfDay
            : dayOffset * 86400 - currentSecondsOfDay + nextBus.secOfDay;

        return {
          isOffToday,
          nextBus,
          upcoming: activeForDay.slice(0, 4),
          daysAhead: dayOffset,
          nextDayName: targetDate.toLocaleDateString("en-US", { weekday: "long" }),
          diffSeconds,
        };
      }
    }

    return {
      isOffToday,
      nextBus: null,
      upcoming: [],
      daysAhead: 0,
      nextDayName: "",
      diffSeconds: 0,
    };
  }, [selectedRoute, direction, nowMs]);

  if (!selectedRoute || allRoutes.length === 0) return null;

  const stopPreview =
    selectedRoute.stops && selectedRoute.stops.length > 0
      ? selectedRoute.stops.map((s) => s.name)
      : selectedRoute.name
          .split(/\s*(?:<>|>)\s*/)
          .map((s) => s.trim())
          .filter(Boolean);

  return (
    <div className="tr-cd" aria-label="Next Bus Live Countdown">
      <div className="tr-l">
        <div className="tr-lh">
          <span className="tr-ic">
            <Bus className="i" />
          </span>
          <div>
            <h2>
              Next bus countdown<span className="tr-lv">LIVE</span>
            </h2>
            <p>Select your route to track the next departure</p>
          </div>
          <div className="tr-dr" role="group" aria-label="Direction">
            <button
              type="button"
              aria-pressed={direction === "from_home"}
              onClick={() => setDirection("from_home")}
            >
              To campus
            </button>
            <button
              type="button"
              aria-pressed={direction === "from_campus"}
              onClick={() => setDirection("from_campus")}
            >
              <ArrowLeftRight className="i" />
              From campus
            </button>
          </div>
        </div>

        <div className="tr-f">
          <label htmlFor="rs">Route</label>
          <div className="tr-sw">
            <select
              id="rs"
              value={selectedRoute._key}
              onChange={(e) => handleSelectRoute(e.target.value)}
            >
              {regularRoutes.length > 0 && (
                <optgroup label="Regular">
                  {regularRoutes.map((route) => (
                    <option key={`Regular_${route.id}`} value={`Regular_${route.id}`}>
                      {formatCleanRouteOption(route.name)}
                    </option>
                  ))}
                </optgroup>
              )}
              {shuttleRoutes.length > 0 && (
                <optgroup label="Shuttle">
                  {shuttleRoutes.map((route) => (
                    <option key={`Shuttle_${route.id}`} value={`Shuttle_${route.id}`}>
                      {formatCleanRouteOption(route.name)}
                    </option>
                  ))}
                </optgroup>
              )}
              {fridayRoutes.length > 0 && (
                <optgroup label="Friday">
                  {fridayRoutes.map((route) => (
                    <option key={`Friday_${route.id}`} value={`Friday_${route.id}`}>
                      {formatCleanRouteOption(route.name)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <ChevronDown className="i" />
          </div>
        </div>

        {stopPreview.length > 0 && (
          <div className="tr-sm">
            <MapPin className="i" />
            <span>{stopPreview.join(" → ")}</span>
          </div>
        )}
      </div>

      <div className="tr-r">
        {nowMs === null ? (
          <>
            <small>Calculating next departure…</small>
            <div className="tr-cn">
              <b>—</b>
            </div>
          </>
        ) : scheduleInfo?.nextBus ? (
          <>
            <small>
              {scheduleInfo.daysAhead === 0
                ? "Next service today"
                : scheduleInfo.daysAhead === 1
                ? "Last bus departed · tomorrow first bus"
                : `Route off today · next service`}
            </small>
            <div className="tr-cn">
              <b>{formatCountdown(scheduleInfo.diffSeconds)}</b>
              <span>
                <Clock className="i" />
                {formatTime(scheduleInfo.nextBus.time)}
              </span>
            </div>
            {scheduleInfo.upcoming.length > 0 && (
              <div className="tr-up">
                <em>
                  {scheduleInfo.daysAhead > 1
                    ? `${scheduleInfo.nextDayName} · `
                    : scheduleInfo.daysAhead === 1
                    ? "Tomorrow · "
                    : ""}
                  Upcoming:
                </em>
                {scheduleInfo.upcoming.slice(0, 3).map((u) => (
                  <span key={u.id}>{formatTime(u.time)}</span>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <small>No service found</small>
            <div className="tr-cn">
              <b>—</b>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
