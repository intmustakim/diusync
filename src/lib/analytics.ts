import { useEffect, useState } from "react";
import {
  onDisconnect,
  push,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
} from "firebase/database";
import { db } from "./firebase";
import { useDbValue } from "./db";

const ANALYTICS_SUMMARY_CACHE_KEY = "diusync_analytics_summary_v1";
const SUMMARY_CACHE_TTL_MS = 180_000;
const HEARTBEAT_INTERVAL_MS = 180_000;

/** Local calendar date, e.g. 2026-09-10. */
export function dayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const bump = (path: string) =>
  runTransaction(ref(db, path), (current: unknown) =>
    typeof current === "number" ? current + 1 : 1,
  ).catch(() => undefined);

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — counting still works, just less precisely */
  }
}

const ADMIN_PATH_PREFIXES = ["/main/system", "/control-room", "/security", "/admin"];

export function isAdminRoutePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return ADMIN_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Counts one visit for the current public page (views & unique daily/total visitors).
 * Online presence is tracked globally for public pages via useTrackPublicOnline().
 */
export function useTrackVisit() {
  useEffect(() => {
    const pathname = typeof window !== "undefined" ? window.location.pathname : "";
    if (isAdminRoutePath(pathname)) return;

    const date = dayKey();

    // Count view once per browser session per day to avoid excessive RTDB write transactions
    let alreadyCountedSession = false;
    try {
      const sessionKey = `diu-visit-session-${date}`;
      alreadyCountedSession = window.sessionStorage.getItem(sessionKey) === "1";
      if (!alreadyCountedSession) {
        window.sessionStorage.setItem(sessionKey, "1");
      }
    } catch {
      // sessionStorage unavailable
    }

    if (!alreadyCountedSession) {
      void bump("analytics/totals/views");
      void bump(`analytics/daily/${date}/views`);
    }

    if (!readLocal(`diu-visit-${date}`)) {
      writeLocal(`diu-visit-${date}`, "1");
      void bump(`analytics/daily/${date}/visitors`);
    }
    if (!readLocal("diu-visitor-id")) {
      writeLocal("diu-visitor-id", `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
      void bump("analytics/totals/visitors");
    }
  }, []);
}

/**
 * Tracks realtime "online now" presence ONLY for public website pages.
 * Admin panel pages are excluded so the admin panel shows live website visitors.
 */
export function useTrackPublicOnline(pathname: string | null | undefined) {
  const isPublic = !isAdminRoutePath(pathname);

  useEffect(() => {
    if (!isPublic) return;

    const sessionRef = push(ref(db, "analytics/online"));
    void set(sessionRef, serverTimestamp()).catch(() => undefined);
    void onDisconnect(sessionRef).remove();
    const heartbeat = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      void set(sessionRef, serverTimestamp()).catch(() => undefined);
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      clearInterval(heartbeat);
      void remove(sessionRef).catch(() => undefined);
    };
  }, [isPublic]);
}

export interface AnalyticsDay {
  date: string;
  views: number;
  visitors: number;
}

export interface AnalyticsSnapshot {
  totalViews: number;
  totalVisitors: number;
  todayViews: number;
  todayVisitors: number;
  onlineNow: number;
  recent: AnalyticsDay[];
  loading: boolean;
}

export interface UseAnalyticsOptions {
  /** Load full daily history (admin dashboard only). Public pages use Edge-cached summary. */
  includeHistory?: boolean;
  /** Subscribe to realtime online presence (1s updates) without loading full daily history. */
  realtimeOnline?: boolean;
}

interface SummaryResponse {
  totalViews?: number;
  totalVisitors?: number;
  todayViews?: number;
  todayVisitors?: number;
  onlineNow?: number;
  fetchedAt?: number;
}

function readCachedSummary(): SummaryResponse | null {
  try {
    const raw = sessionStorage.getItem(ANALYTICS_SUMMARY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SummaryResponse;
    if (parsed && typeof parsed.fetchedAt === "number") {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeCachedSummary(summary: SummaryResponse) {
  try {
    sessionStorage.setItem(ANALYTICS_SUMMARY_CACHE_KEY, JSON.stringify(summary));
  } catch {
    // Ignore storage errors
  }
}

function usePublicAnalyticsSummary(enabled: boolean): AnalyticsSnapshot {
  const [summary, setSummary] = useState<SummaryResponse | null>(() =>
    enabled && typeof window !== "undefined" ? readCachedSummary() : null,
  );
  const [loading, setLoading] = useState<boolean>(() =>
    enabled ? !summary : false,
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const loadSummary = async (force = false) => {
      const cached = readCachedSummary();
      if (
        !force &&
        cached &&
        typeof cached.fetchedAt === "number" &&
        Date.now() - cached.fetchedAt < SUMMARY_CACHE_TTL_MS
      ) {
        if (active) {
          setSummary(cached);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/analytics/summary?day=${encodeURIComponent(dayKey())}`);
        if (!res.ok) throw new Error(`Summary HTTP ${res.status}`);
        const json = (await res.json()) as SummaryResponse;
        const next: SummaryResponse = { ...json, fetchedAt: Date.now() };
        writeCachedSummary(next);
        if (active) {
          setSummary(next);
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    };

    void loadSummary(false);

    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      void loadSummary(true);
    }, 60_000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled]);

  return {
    totalViews: summary?.totalViews ?? 0,
    totalVisitors: summary?.totalVisitors ?? 0,
    todayViews: summary?.todayViews ?? 0,
    todayVisitors: summary?.todayVisitors ?? 0,
    onlineNow: summary?.onlineNow ?? 0,
    recent: [],
    loading,
  };
}

/**
 * Realtime counters for the admin dashboard (includeHistory: true),
 * or Edge-cached lightweight summary for public pages (default).
 */
export function useAnalytics(options: UseAnalyticsOptions = {}): AnalyticsSnapshot {
  const includeHistory = options.includeHistory === true;
  const realtimeOnline = includeHistory || options.realtimeOnline === true;
  const publicSnapshot = usePublicAnalyticsSummary(!includeHistory);

  const { data: totals, loading: totalsLoading } = useDbValue<{
    views?: number;
    visitors?: number;
  }>(includeHistory ? "analytics/totals" : null);
  const { data: daily, loading: dailyLoading } = useDbValue<
    Record<string, { views?: number; visitors?: number }>
  >(includeHistory ? "analytics/daily" : null);
  const { data: online } = useDbValue<Record<string, number>>(
    realtimeOnline ? "analytics/online" : null,
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!realtimeOnline) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [realtimeOnline]);

  const cutoff = nowMs - 120_000;
  const liveOnlineNow = Object.values(online ?? {}).filter(
    (stamp) => typeof stamp !== "number" || stamp > cutoff,
  ).length;

  if (!includeHistory) {
    return realtimeOnline
      ? { ...publicSnapshot, onlineNow: online ? liveOnlineNow : publicSnapshot.onlineNow }
      : publicSnapshot;
  }

  const today = dayKey();
  const onlineNow = liveOnlineNow;

  const recent: AnalyticsDay[] = Object.entries(daily ?? {})
    .map(([date, value]) => ({
      date,
      views: value?.views ?? 0,
      visitors: value?.visitors ?? 0,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  return {
    totalViews: totals?.views ?? 0,
    totalVisitors: totals?.visitors ?? 0,
    todayViews: daily?.[today]?.views ?? 0,
    todayVisitors: daily?.[today]?.visitors ?? 0,
    onlineNow,
    recent,
    loading: totalsLoading || dailyLoading,
  };
}
