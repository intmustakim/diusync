"use client";

import { useEffect, useState } from "react";
import type { ClassEntry, Teacher } from "@/lib/types";

const LIVE_DEPT_IDS = new Set([
  "nfe",
  "cis",
  "eng",
  "english",
  "ags",
  "bph",
  "mct",
  "jmc",
]);

export function isLiveDeptId(deptId: string | undefined | null): boolean {
  const id = (deptId || "").trim().toLowerCase();
  return LIVE_DEPT_IDS.has(id);
}

interface DeptDirectoryState {
  directory: Record<string, string[]>;
  version: string | null;
  totalEntries: number;
}

interface DeptRoutineState {
  classes: ClassEntry[];
  availableSections: string[];
  faculty: Teacher[];
  version: string | null;
}

const dirCache = new Map<string, DeptDirectoryState>();
const dirPromises = new Map<string, Promise<DeptDirectoryState>>();
const secCache = new Map<string, DeptRoutineState>();

async function fetchDeptDirectory(dept: string): Promise<DeptDirectoryState> {
  const key = dept.toLowerCase();
  const cached = dirCache.get(key);
  if (cached) return cached;

  const existing = dirPromises.get(key);
  if (existing) return existing;

  const p = fetch(`/api/dept-routine?dept=${encodeURIComponent(key)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((json): DeptDirectoryState => {
      const state: DeptDirectoryState = {
        directory: json?.directory || {},
        version: json?.version ? String(json.version) : null,
        totalEntries: Number(json?.totalEntries || 0),
      };
      if (Object.keys(state.directory).length > 0 || json?.success) {
        dirCache.set(key, state);
      }
      return state;
    })
    .catch((): DeptDirectoryState => ({ directory: {}, version: null, totalEntries: 0 }))
    .finally(() => {
      dirPromises.delete(key);
    });

  dirPromises.set(key, p);
  return p;
}

export function useDeptRoutineDirectory(
  deptId: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const key = (deptId || "").trim().toLowerCase();
  const shouldFetch = enabled && isLiveDeptId(key);

  const [state, setState] = useState<DeptDirectoryState>(() =>
    shouldFetch && dirCache.get(key)
      ? dirCache.get(key)!
      : { directory: {}, version: null, totalEntries: 0 }
  );
  const [loading, setLoading] = useState<boolean>(() =>
    shouldFetch ? !dirCache.get(key) : false
  );

  useEffect(() => {
    if (!shouldFetch) {
      setLoading(false);
      return;
    }
    const cached = dirCache.get(key);
    if (cached) {
      setState(cached);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchDeptDirectory(key).then((res) => {
      if (!active) return;
      setState(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [key, shouldFetch]);

  return {
    directory: shouldFetch ? state.directory : {},
    version: shouldFetch ? state.version : null,
    totalEntries: shouldFetch ? state.totalEntries : 0,
    loading,
  };
}

export function useDeptRoutine(
  deptId: string,
  batch: string,
  sectionKey: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const key = (deptId || "").trim().toLowerCase();
  const normBatch = (batch || "").trim();
  const normSec = (sectionKey || "").trim().toUpperCase();
  const shouldFetch = enabled && isLiveDeptId(key) && Boolean(normBatch);

  const cacheKey = `${key}:${normBatch}:${normSec}`;

  const [data, setData] = useState<DeptRoutineState>(() =>
    shouldFetch && secCache.get(cacheKey)
      ? secCache.get(cacheKey)!
      : { classes: [], availableSections: [], faculty: [], version: null }
  );
  const [loading, setLoading] = useState<boolean>(() =>
    shouldFetch ? !secCache.get(cacheKey) : false
  );

  useEffect(() => {
    if (!shouldFetch) {
      setLoading(false);
      return;
    }
    const cached = secCache.get(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      dept: key,
      batch: normBatch,
      ...(normSec ? { section: normSec } : {}),
    });
    fetch(`/api/dept-routine?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active) return;
        const next: DeptRoutineState = {
          classes: Array.isArray(json?.classes) ? json.classes : [],
          availableSections: Array.isArray(json?.availableSections)
            ? json.availableSections
            : [],
          faculty: Array.isArray(json?.faculty) ? json.faculty : [],
          version: json?.version ? String(json.version) : null,
        };
        if (json?.success && normSec) {
          secCache.set(cacheKey, next);
        }
        setData(next);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cacheKey, key, normBatch, normSec, shouldFetch]);

  return {
    classes: shouldFetch ? data.classes : [],
    availableSections: shouldFetch ? data.availableSections : [],
    faculty: shouldFetch ? data.faculty : [],
    version: shouldFetch ? data.version : null,
    loading,
  };
}

const STATS_COOKIE_NAME = "diusync_live_stats";
const SITE_BUILD_ID = process.env.NEXT_PUBLIC_SITE_BUILD_ID || "v1";

function readStatsCookie(): { v: string; batches: number; sections: number } | null {
  if (typeof document === "undefined") return null;
  try {
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${STATS_COOKIE_NAME}=`));
    if (!match) return null;
    const raw = decodeURIComponent(match.split("=").slice(1).join("="));
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.batches === "number" &&
      typeof parsed.sections === "number"
    ) {
      return parsed;
    }
  } catch {
    // ignore malformed cookie
  }
  return null;
}

function writeStatsCookie(batches: number, sections: number) {
  if (typeof document === "undefined") return;
  try {
    const payload = encodeURIComponent(
      JSON.stringify({ v: SITE_BUILD_ID, batches, sections })
    );
    document.cookie = `${STATS_COOKIE_NAME}=${payload}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {
    // ignore
  }
}

export function useLiveDeptsSummaryStats() {
  const [stats, setStats] = useState<{ batches: number; sections: number }>({
    batches: 0,
    sections: 0,
  });

  useEffect(() => {
    const cached = readStatsCookie();
    if (cached && cached.v === SITE_BUILD_ID) {
      setStats({ batches: cached.batches, sections: cached.sections });
      return;
    }

    let active = true;
    fetch("/api/dept-routine?dept=summary")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.success) return;
        const batches = Number(json.batches || 0);
        const sections = Number(json.sections || 0);
        setStats({ batches, sections });
        writeStatsCookie(batches, sections);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return stats;
}
