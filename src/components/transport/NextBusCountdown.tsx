"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bus, Clock, MapPin, ArrowRightLeft } from "lucide-react";
import type { Route } from "./RouteDetails";

interface NextBusCountdownProps {
  regularRoutes: Route[];
  shuttleRoutes: Route[];
  fridayRoutes: Route[];
  formatTime: (timeStr: string) => string;
}

const STORAGE_KEY = "diusync_transport_fav_route_v2";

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
    <section
      aria-label="Next Bus Live Countdown"
      className="mb-6 rounded-[18px] border border-[var(--bd)] bg-[var(--sub)] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--pri)] text-[var(--onpri)]">
            <Bus className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--fg)]">Next Bus Countdown</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--bd)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                LIVE
              </span>
            </div>
            <p className="text-xs text-[var(--mut)]">
              Select your route to track the next departure
            </p>
          </div>
        </div>

        {/* Direction Switch */}
        <div className="inline-flex rounded-[10px] border border-[var(--bd)] bg-[var(--bg)] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDirection("from_home")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              direction === "from_home"
                ? "bg-[var(--pri)] text-[var(--onpri)]"
                : "text-[var(--mut)] hover:text-[var(--fg)]"
            }`}
          >
            To Campus
          </button>
          <button
            type="button"
            onClick={() => setDirection("from_campus")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              direction === "from_campus"
                ? "bg-[var(--pri)] text-[var(--onpri)]"
                : "text-[var(--mut)] hover:text-[var(--fg)]"
            }`}
          >
            <ArrowRightLeft className="h-3 w-3" />
            From Campus
          </button>
        </div>
      </div>

      {/* Route Selector + Countdown Display */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label
            htmlFor="next-bus-route-select"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--mut)]"
          >
            Route
          </label>
          <select
            id="next-bus-route-select"
            value={selectedRoute._key}
            onChange={(e) => handleSelectRoute(e.target.value)}
            className="w-full rounded-[10px] border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-xs font-medium text-[var(--fg)] outline-none focus:border-[var(--fg)]"
          >
            {allRoutes.map((route) => (
              <option key={route._key} value={route._key}>
                [{route._group}] {route.name}
              </option>
            ))}
          </select>

          {stopPreview.length > 0 && (
            <div className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[var(--mut)]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="line-clamp-2">{stopPreview.join(" → ")}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between rounded-[12px] border border-[var(--bd)] bg-[var(--bg)] p-3.5 sm:p-4">
          {nowMs === null ? (
            <div className="flex items-center gap-2 text-xs text-[var(--mut)] py-3">
              <Clock className="h-4 w-4 animate-spin" />
              <span>Calculating next departure…</span>
            </div>
          ) : scheduleInfo?.nextBus ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--mut)]">
                    {scheduleInfo.daysAhead === 0
                      ? "Next departure in"
                      : scheduleInfo.isOffToday
                      ? `Off today · Next bus (${scheduleInfo.nextDayName})`
                      : scheduleInfo.daysAhead === 1
                      ? "Last bus departed · Tomorrow first bus"
                      : `Next service (${scheduleInfo.nextDayName})`}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2.5">
                    <span className="text-2xl font-extrabold tabular-nums tracking-tight text-[var(--fg)] sm:text-3xl">
                      {formatCountdown(scheduleInfo.diffSeconds)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--bd)] bg-[var(--sub)] px-2 py-0.5 text-xs font-bold text-[var(--fg)]">
                      <Clock className="h-3 w-3" />
                      {formatTime(scheduleInfo.nextBus.time)}
                    </span>
                  </div>
                </div>
              </div>

              {scheduleInfo.upcoming.length > 1 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--bd)] pt-2.5">
                  <span className="text-[11px] font-medium text-[var(--mut)] mr-1">
                    Upcoming:
                  </span>
                  {scheduleInfo.upcoming.map((u) => (
                    <span
                      key={u.id}
                      className="rounded-md border border-[var(--bd)] bg-[var(--sub)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--fg)]"
                    >
                      {formatTime(u.time)}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[var(--mut)] py-2">
              <Clock className="h-4 w-4" />
              <span>
                No{" "}
                {direction === "from_home" ? "To Campus" : "From Campus"}{" "}
                departures listed for this route.
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
