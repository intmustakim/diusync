"use client";

import { useEffect, useState } from "react";
import type { ClassEntry } from "@/lib/types";

export function isDiuhubDeptId(deptId: string | undefined | null): boolean {
  const id = (deptId || "").trim().toLowerCase();
  return id === "nfe" || id === "cis";
}

interface DiuhubDirectoryState {
  directory: Record<string, string[]>;
  version: string | null;
  totalEntries: number;
}

const dirCache = new Map<string, DiuhubDirectoryState>();
const dirPromises = new Map<string, Promise<DiuhubDirectoryState>>();

const secCache = new Map<
  string,
  { classes: ClassEntry[]; availableSections: string[]; version: string | null }
>();

async function fetchDiuhubDir(dept: string): Promise<DiuhubDirectoryState> {
  const key = dept.toLowerCase();
  const cached = dirCache.get(key);
  if (cached) return cached;

  const existing = dirPromises.get(key);
  if (existing) return existing;

  const p = fetch(`/api/diuhub/routine?dept=${encodeURIComponent(key)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((json): DiuhubDirectoryState => {
      const state: DiuhubDirectoryState = {
        directory: json?.directory || {},
        version: json?.version ? String(json.version) : null,
        totalEntries: Number(json?.totalEntries || 0),
      };
      if (Object.keys(state.directory).length > 0 || json?.success) {
        dirCache.set(key, state);
      }
      return state;
    })
    .catch((): DiuhubDirectoryState => ({ directory: {}, version: null, totalEntries: 0 }))
    .finally(() => {
      dirPromises.delete(key);
    });

  dirPromises.set(key, p);
  return p;
}

export function useDiuhubDirectory(
  deptId: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const key = (deptId || "").trim().toLowerCase();
  const shouldFetch = enabled && isDiuhubDeptId(key);

  const [state, setState] = useState<DiuhubDirectoryState>(() =>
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
    fetchDiuhubDir(key).then((res) => {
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

export function useDiuhubRoutine(
  deptId: string,
  batch: string,
  sectionKey: string,
  options: { enabled?: boolean } = {}
) {
  const { enabled = true } = options;
  const key = (deptId || "").trim().toLowerCase();
  const normBatch = (batch || "").trim();
  const normSec = (sectionKey || "").trim().toUpperCase();
  const shouldFetch = enabled && isDiuhubDeptId(key) && Boolean(normBatch);

  const cacheKey = `${key}:${normBatch}:${normSec}`;

  const [data, setData] = useState<{
    classes: ClassEntry[];
    availableSections: string[];
    version: string | null;
  }>(() =>
    shouldFetch && secCache.get(cacheKey)
      ? secCache.get(cacheKey)!
      : { classes: [], availableSections: [], version: null }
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
    fetch(`/api/diuhub/routine?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active) return;
        const next = {
          classes: Array.isArray(json?.classes) ? json.classes : [],
          availableSections: Array.isArray(json?.availableSections)
            ? json.availableSections
            : [],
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
    version: shouldFetch ? data.version : null,
    loading,
  };
}
