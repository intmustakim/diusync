import { useEffect } from "react";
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

/**
 * Counts one visit for the current page and keeps a realtime "online now"
 * presence marker alive while the page is open.
 */
export function useTrackVisit() {
  useEffect(() => {
    const date = dayKey();

    void bump("analytics/totals/views");
    void bump(`analytics/daily/${date}/views`);

    if (!readLocal(`diu-visit-${date}`)) {
      writeLocal(`diu-visit-${date}`, "1");
      void bump(`analytics/daily/${date}/visitors`);
    }
    if (!readLocal("diu-visitor-id")) {
      writeLocal("diu-visitor-id", `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
      void bump("analytics/totals/visitors");
    }

    const sessionRef = push(ref(db, "analytics/online"));
    void set(sessionRef, serverTimestamp()).catch(() => undefined);
    void onDisconnect(sessionRef).remove();
    const heartbeat = setInterval(() => {
      void set(sessionRef, serverTimestamp()).catch(() => undefined);
    }, 30_000);

    return () => {
      clearInterval(heartbeat);
      void remove(sessionRef).catch(() => undefined);
    };
  }, []);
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

/** Realtime counters for the admin dashboard. */
export function useAnalytics(): AnalyticsSnapshot {
  const { data: totals, loading: totalsLoading } = useDbValue<{
    views?: number;
    visitors?: number;
  }>("analytics/totals");
  const { data: daily, loading: dailyLoading } = useDbValue<
    Record<string, { views?: number; visitors?: number }>
  >("analytics/daily");
  const { data: online } = useDbValue<Record<string, number>>("analytics/online");

  const today = dayKey();
  const cutoff = Date.now() - 120_000;
  const onlineNow = Object.values(online ?? {}).filter(
    (stamp) => typeof stamp !== "number" || stamp > cutoff,
  ).length;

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
