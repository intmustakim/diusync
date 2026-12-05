"use client";

import { useState, useEffect, useMemo } from "react";
import type { ClassEntry } from "@/lib/types";
import { getDayFromDate } from "@/components/routine/ExamRoutineGrid";

export interface SweExamApiRoomColumn {
  col: number;
  seats: number;
}

export interface SweExamApiRoom {
  room: string;
  seats: number;
  columns?: SweExamApiRoomColumn[];
}

export interface SweExamApiItem {
  date: string;
  slot: string;
  slotTime: string;
  sections: string[];
  code: string;
  title: string;
  teacher?: string;
  exam?: {
    type?: string;
    semester?: string;
  };
  rooms?: SweExamApiRoom[];
  total?: number;
  approvedBy?: string;
  seatPlanLive?: boolean;
  seatPlanStatus?: string;
}

export interface SweExamDirectory {
  [batch: string]: string[];
}

export interface SweExamMetaSummary {
  term: string;
  semester: string;
  examType: "mid" | "final";
}

// In-memory module cache to prevent redundant fetches
let cachedDirectory: SweExamDirectory | null = null;
let cachedSweMeta: SweExamMetaSummary | null = null;
let directoryFetchPromise: Promise<{ directory: SweExamDirectory; meta: SweExamMetaSummary | null }> | null = null;

export async function fetchSweExamDirectory(): Promise<{
  directory: SweExamDirectory;
  meta: SweExamMetaSummary | null;
}> {
  if (cachedDirectory && cachedSweMeta) {
    return { directory: cachedDirectory, meta: cachedSweMeta };
  }
  if (directoryFetchPromise) return directoryFetchPromise;

  directoryFetchPromise = (async () => {
    try {
      const [subjRes, metaRes] = await Promise.all([
        fetch("/api/seatplan/subjects"),
        fetch("/api/seatplan/meta").catch(() => null),
      ]);

      if (metaRes && metaRes.ok) {
        const parsedMeta = await metaRes.json().catch(() => null);
        if (parsedMeta && (parsedMeta.examType === "mid" || parsedMeta.examType === "final")) {
          cachedSweMeta = parsedMeta;
        }
      }

      if (!subjRes.ok) throw new Error("Failed to fetch subjects");
      const subjects: Array<{ sections?: string[] }> = await subjRes.json();

      const dir: Record<string, Set<string>> = {};
      for (const subj of subjects) {
        if (!Array.isArray(subj.sections)) continue;
        for (const secStr of subj.sections) {
          const parts = secStr.split("_");
          if (parts.length >= 2) {
            const b = parts[0];
            const s = parts.slice(1).join("_");
            if (!dir[b]) dir[b] = new Set();
            dir[b].add(s);
          }
        }
      }

      const result: SweExamDirectory = {};
      for (const [batch, secSet] of Object.entries(dir)) {
        result[batch] = Array.from(secSet).sort((a, b) => {
          // Sort short section names cleanly (A, B, C... then longer names)
          if (a.length === b.length) return a.localeCompare(b);
          return a.length - b.length;
        });
      }

      cachedDirectory = result;
      return { directory: result, meta: cachedSweMeta };
    } catch (err) {
      console.error("Error fetching SWE exam directory:", err);
      // Fallback default batches & sections for SWE
      const fallback: SweExamDirectory = {
        "40": ["A", "B", "C", "D", "E", "F", "G", "H"],
        "41": ["A", "B", "C", "CS", "D", "DS", "E", "F", "G", "Non Major", "ST"],
        "42": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"],
        "43": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O"],
        "44": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
        "45": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"],
        "46": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O"],
        "47": ["A", "B", "C", "D", "E", "F", "G", "H"],
        "48": ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O"],
        "49": ["A", "B", "C", "D", "E", "F", "G", "H", "I"],
      };
      cachedDirectory = fallback;
      return { directory: fallback, meta: cachedSweMeta };
    } finally {
      directoryFetchPromise = null;
    }
  })();

  return directoryFetchPromise;
}

export function useSweExamDirectory(options: { enabled?: boolean } = {}) {
  const enabled = options.enabled ?? true;
  const [directory, setDirectory] = useState<SweExamDirectory>(() => (enabled && cachedDirectory ? cachedDirectory : {}));
  const [sweMeta, setSweMeta] = useState<SweExamMetaSummary | null>(() => (enabled ? cachedSweMeta : null));
  const [loading, setLoading] = useState<boolean>(() => (enabled ? !cachedDirectory : false));

  useEffect(() => {
    if (!enabled) {
      setDirectory({});
      setSweMeta(null);
      setLoading(false);
      return;
    }
    let mounted = true;
    fetchSweExamDirectory().then(({ directory: dir, meta }) => {
      if (mounted) {
        setDirectory(dir);
        setSweMeta(meta);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [enabled]);

  return { directory, loading, examTerm: sweMeta?.examType ?? null, sweMeta };
}

export function formatSweRooms(rooms?: SweExamApiRoom[]): string {
  if (!rooms || rooms.length === 0) return "Exam Hall (Check Seat Plan)";
  return rooms
    .map((r) => {
      const roomName = r.room.startsWith("Room") ? r.room : `Room ${r.room}`;
      return r.seats ? `${roomName} (${r.seats} seats)` : roomName;
    })
    .join(" • ");
}

export function transformSweItemToClassEntry(
  item: SweExamApiItem,
  batch: string,
  section: string
): ClassEntry {
  // Convert "2026-10-28" to "28/10/2026"
  const formattedDate = item.date
    ? item.date.split("-").reverse().join("/")
    : "";
  const day = getDayFromDate(formattedDate || item.date);

  // Split slotTime (e.g. "9:00 am – 10:30 am")
  const times = (item.slotTime || "").split(/[–—-]/);
  const startTime = times[0] ? times[0].trim() : "09:00";
  const endTime = times[1] ? times[1].trim() : "10:30";

  const isSeatPlanLive = item.seatPlanLive !== false && Array.isArray(item.rooms) && item.rooms.length > 0;
  const roomText = isSeatPlanLive ? formatSweRooms(item.rooms) : "";

  return {
    id: `${item.code}_${item.date}_${item.slot}_${section}`,
    courseCode: item.code,
    courseName: item.title,
    date: formattedDate,
    day,
    startTime,
    endTime,
    room: roomText || "TBA",
    rawRoom: roomText,
    teacher: item.teacher || "TBA",
    teacherInitials: item.teacher || "TBA",
    facultyCode: item.teacher || "TBA",
    batch: String(batch),
    section: section ? section.toUpperCase() : "ALL",
    department: "swe",
    status: "approved",
    confidence: 1,
    raw: item,
  };
}

export function useSweExamRoutine(
  batch: string,
  requestedSection: string,
  options?: { savedSection?: string | null; enabled?: boolean }
) {
  const enabled = options?.enabled ?? true;
  const { directory, loading: dirLoading } = useSweExamDirectory();
  const availableSections = useMemo(() => directory[batch] || [], [directory, batch]);

  // Determine active section
  const [activeSection, setActiveSection] = useState<string>(() => {
    const normReq = (requestedSection || "").toUpperCase();
    if (normReq && normReq !== "ALL") return normReq;
    if (options?.savedSection) return options.savedSection.toUpperCase();
    return "A";
  });

  // Keep activeSection in sync if requestedSection changes
  useEffect(() => {
    if (!enabled) return;
    const norm = (requestedSection || "").toUpperCase();
    if (norm && norm !== "ALL") {
      setActiveSection(norm);
    } else if (availableSections.length > 0 && !availableSections.includes(activeSection)) {
      if (options?.savedSection && availableSections.includes(options.savedSection.toUpperCase())) {
        setActiveSection(options.savedSection.toUpperCase());
      } else {
        setActiveSection(availableSections[0]);
      }
    }
  }, [enabled, requestedSection, availableSections, options?.savedSection]);

  const [items, setItems] = useState<SweExamApiItem[]>([]);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !batch) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);

    const secToFetch = activeSection || "A";
    const targetUrl = `/api/seatplan/${batch}_${secToFetch}`;

    fetch(targetUrl)
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: SweExamApiItem[]) => {
        if (mounted) {
          if (Array.isArray(data)) {
            setItems(data);
          } else {
            setItems([]);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          console.error("Error fetching SWE exam routine:", err);
          setError(err.message || "Failed to load SWE exam routine");
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [batch, activeSection]);

  const classes = useMemo<ClassEntry[]>(() => {
    return items.map((item) =>
      transformSweItemToClassEntry(item, batch, activeSection || "ALL")
    );
  }, [items, batch, activeSection]);

  const examMeta = useMemo(() => {
    const first = items[0];
    const seatPlanLive = items.some(
      (i) => i.seatPlanLive !== false && Array.isArray(i.rooms) && i.rooms.length > 0
    );
    return {
      examTerm: first?.exam?.type === "final" ? "final" : "mid",
      semester: first?.exam?.semester || "Fall 2026",
      totalSeats: first?.total || 0,
      seatPlanLive,
    };
  }, [items]);

  return {
    classes,
    availableSections,
    activeSection,
    setActiveSection,
    loading: loading || dirLoading,
    error,
    examMeta,
  };
}
