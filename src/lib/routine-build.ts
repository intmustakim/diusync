import type { AiExtractionResult } from "./ai.functions";
import { normalizeDay, formatTime, timeToMinutes, dayIndex } from "./normalize";
import type { ClassEntry } from "./types";

export interface DraftClass extends Omit<ClassEntry, "id"> {
  id: string;
  confidence: number;
  status: "approved" | "pending" | "rejected";
}

export interface Draft {
  semester?: string | null;
  academicYear?: string | null;
  effectiveFrom?: string | null;
  department?: string | null;
  /** Department chosen by the admin at upload time. */
  departmentId?: string;
  /** Class routine or exam routine, chosen at upload time. */
  routineType?: "class" | "exam";
  examTerm?: "mid" | "final" | null;
  university?: string | null;
  classes: DraftClass[];
  /** Course codes printed in the document that no class uses. */
  missingCodes?: string[];
  /** Full validation report from V2 parser — shown in review dashboard. */
  parseReport?: import('./types').ParseReport | null;
}

let counter = 0;
const nextId = () => `d${Date.now().toString(36)}${(counter++).toString(36)}`;

/** Validate + normalize AI output into review-ready draft classes. */
export function buildDraft(results: AiExtractionResult[]): Draft {
  const classes: DraftClass[] = [];
  const semester: string | null = null;
  const academicYear: string | null = null;
  const effectiveFrom: string | null = null;
  const department: string | null = null;
  const university: string | null = null;

  for (const result of results) {
    // result no longer has semester etc, it is just { classes: [] }
    // These defaults can stay null
    for (const item of result.classes ?? []) {
      const rawBatch = String(item.batch ?? "").trim();
      const numBatch = rawBatch.replace(/\D/g, "");
      const batch = numBatch || rawBatch.toUpperCase();
      if (!batch) continue;
      
      const rawSec = String(item.section ?? "ALL").trim().toUpperCase();
      const section = rawSec.replace(/[^A-Z0-9]/g, "") || "ALL";
      if (!section) continue;

      const day = normalizeDay(item.day);
      if (!day) continue;

      const confidence = typeof item.confidence === "number" ? item.confidence : 0.75;
      const labSection =
        (item as { labSection?: string | null }).labSection
          ?.trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "") || null;

      classes.push({
        id: nextId(),
        batch,
        section,
        labSection: labSection && labSection !== section ? labSection : null,
        day,
        date: item.date?.trim() || null,
        startTime: item.startTime ? formatTime(item.startTime) : null,
        endTime: item.endTime ? formatTime(item.endTime) : null,
        courseCode: item.courseCode?.trim() || null,
        courseName: item.courseName?.trim() || null,
        teacher: item.teacherInitials?.trim() || null,
        teacherInitials: item.teacherInitials?.trim() || null,
        room: item.room?.trim() || null,
        confidence,
        status: confidence >= 0.9 ? "approved" : "pending",
      });
    }
  }

  return { semester, academicYear, effectiveFrom, department, university, classes: dedupe(classes) };
}

function signature(entry: DraftClass): string {
  return [
    entry.batch,
    entry.section,
    // Two lab groups share a slot; keeping the group in the key stops one
    // of them being dropped as a duplicate.
    entry.labSection ?? "",
    entry.day,
    entry.date ?? "",
    entry.startTime,
    entry.endTime,
    entry.courseCode,
    entry.room,
  ].join("|");
}

function dedupe(classes: DraftClass[]): DraftClass[] {
  const seen = new Map<string, DraftClass>();
  for (const entry of classes) {
    const key = signature(entry);
    const existing = seen.get(key);
    if (!existing || entry.confidence > existing.confidence) seen.set(key, entry);
  }
  return [...seen.values()].sort(
    (a, b) =>
      Number(a.batch) - Number(b.batch) ||
      a.section.localeCompare(b.section) ||
      dayIndex(a.day) - dayIndex(b.day) ||
      timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );
}

export interface Conflict {
  a: ClassEntry | DraftClass;
  b: ClassEntry | DraftClass;
  label: string;
  reason: string;
}

/** A standard class slot is 1 hour 30 minutes. */
export const CLASS_DURATION_MINUTES = 90;

/** Start/end in minutes, repairing missing or impossible end times. */
function slotRange(entry: ClassEntry | DraftClass): { start: number; end: number } | null {
  const start = timeToMinutes(entry.startTime);
  if (start === Number.MAX_SAFE_INTEGER) return null;
  let end = timeToMinutes(entry.endTime);
  // Missing, unparsable, or non-sensical end time -> assume the standard slot.
  if (end === Number.MAX_SAFE_INTEGER || end <= start) end = start + CLASS_DURATION_MINUTES;
  return { start, end };
}

function sameClass(a: ClassEntry | DraftClass, b: ClassEntry | DraftClass): boolean {
  const norm = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();
  return (
    norm(a.courseCode) === norm(b.courseCode) &&
    norm(a.room) === norm(b.room) &&
    norm(a.teacher) === norm(b.teacher)
  );
}

/**
 * Cross-checked conflicts. Compares every pair on the same day for a batch+section,
 * treating each class as a 1h30m slot when the end time is missing or invalid.
 * Also flags the same room or the same teacher booked twice at the same moment.
 */
export function detectConflicts<T extends ClassEntry | DraftClass>(
  classes: T[],
  routineType?: "class" | "exam",
): Conflict[] {
  const conflicts: Conflict[] = [];
  const seenPairs = new Set<string>();

  // In exam routines, multiple batches/sections sit in the same exam room at the same time by design,
  // and invigilators supervise multiple groups. Room and teacher sharing must not be flagged as conflicts.
  const isExam = routineType === "exam" || classes.some((e) => Boolean(e.date));

  const push = (a: T, b: T, label: string, reason: string) => {
    const key = [a.id ?? "", b.id ?? "", reason].sort().join("|");
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    conflicts.push({ a, b, label, reason });
  };

  const overlap = (a: T, b: T) => {
    const ra = slotRange(a);
    const rb = slotRange(b);
    if (!ra || !rb) return false;
    return ra.start < rb.end && rb.start < ra.end;
  };

  const byDay = <K extends string>(keyOf: (entry: T) => K | null) => {
    const groups = new Map<string, T[]>();
    for (const entry of classes) {
      const key = keyOf(entry);
      if (!key) continue;
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    }
    return groups;
  };

  // 1. Same batch + section + day/date
  for (const [, group] of byDay((e) => {
    if (!e.batch || !e.section) return null;
    const dayKey = e.date ? e.date : e.day;
    return `${e.batch}-${e.section}-${dayKey}` as const;
  })) {
    const sorted = [...group].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
    );
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        if (!overlap(a, b)) continue;
        // Two lab groups of the same section run side by side on purpose.
        if (a.labSection && b.labSection && a.labSection !== b.labSection) continue;
        // Different majors (e.g. ST Major vs CS Major vs DS Major) run side by side for the same batch
        const aMajor = (a as any).major?.trim();
        const bMajor = (b as any).major?.trim();
        if (aMajor && bMajor && aMajor !== bMajor) continue;
        // Overlap exams for students with course overlaps
        if (a.courseCode === "OVERLAP" || b.courseCode === "OVERLAP") continue;
        // Suppress conflicts between different courses (electives, overlapping labs/theory) 
        // to reduce false positives and improve user experience.
        if (!sameClass(a, b)) continue;
        
        const label = `Batch ${a.batch}-${a.section} · ${a.date || a.day}`;
        push(
          a,
          b,
          label,
          "Duplicate entry"
        );
      }
    }
  }

  // 2. Same room, same day/date, overlapping slots (Skipped for exam routines where room sharing is standard)
  if (!isExam) {
    for (const [, group] of byDay((e) => {
      if (!e.room) return null;
      const roomUpper = e.room.trim().toUpperCase();
      if (
        roomUpper.includes("ONLINE") || 
        roomUpper === "VIRTUAL" ||
        roomUpper.includes("EXAM") ||
        roomUpper.includes("HALL") ||
        roomUpper === "TBA" ||
        roomUpper === "TBD"
      ) return null;
      const dayKey = e.date ? e.date : e.day;
      return `${e.room.trim().toLowerCase()}-${dayKey}` as const;
    })) {
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i]!;
          const b = group[j]!;
          if (a.batch === b.batch && a.section === b.section) continue;
          if (!overlap(a, b)) continue;
          push(a, b, `Room ${a.room} · ${a.date || a.day}`, "Room booked twice");
        }
      }
    }
  }

  // 3. Same teacher, same day/date, overlapping slots (Skipped for exam routines where invigilation is shared)
  if (!isExam) {
    for (const [, group] of byDay((e) => {
      if (!e.teacher) return null;
      const teacherUpper = e.teacher.trim().toUpperCase();
      if (teacherUpper === "TBA" || teacherUpper === "TBD") return null;
      const dayKey = e.date ? e.date : e.day;
      return `${e.teacher.trim().toLowerCase()}-${dayKey}` as const;
    })) {
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const a = group[i]!;
          const b = group[j]!;
          if (a.batch === b.batch && a.section === b.section) continue;
          if (!overlap(a, b)) continue;
          push(a, b, `${a.teacher} · ${a.date || a.day}`, "Teacher booked twice");
        }
      }
    }
  }

  return conflicts;
}

export function confidenceLabel(confidence: number): {
  label: string;
  tone: "success" | "warning" | "destructive";
} {
  if (confidence >= 0.9) return { label: "High confidence", tone: "success" };
  if (confidence >= 0.8) return { label: "Review recommended", tone: "warning" };
  return { label: "Needs review", tone: "destructive" };
}

export function sanitizeFirebaseKey(raw: string): string {
  return String(raw ?? "")
    .replace(/[.#$\/\[\]]/g, "-")
    .replace(/\s+/g, " ")
    .trim() || "UNKNOWN";
}

/** Shape draft classes into the RTDB payload for a routine version. */
export function draftToVersionPayload(classes: DraftClass[]) {
  const batches: Record<
    string,
    { sections: Record<string, { classes: Record<string, Omit<ClassEntry, "id">> }> }
  > = {};

  for (const entry of classes) {
    if (entry.status === "rejected") continue;
    type ExtendedDraftClass = DraftClass & { major?: string; facultyCode?: string; rawRoom?: string };
    const extEntry = entry as ExtendedDraftClass;
    const majorStr = extEntry.major?.trim() || "";
    const rawSection = majorStr ? `${majorStr}-${entry.section}` : (entry.section || "ALL");
    const sectionKey = sanitizeFirebaseKey(rawSection);
    const batchKey = sanitizeFirebaseKey(entry.batch || "UNKNOWN");
    const classId = sanitizeFirebaseKey(entry.id);
    
    batches[batchKey] ??= { sections: {} };
    const batchNode = batches[batchKey]!;
    batchNode.sections[sectionKey] ??= { classes: {} };
    // faculty code: prefer the explicit facultyCode field (V2 parser), fall back to teacherInitials
    const facultyCode = extEntry.facultyCode ?? entry.teacherInitials ?? entry.teacher ?? null;
    const payload = {
      batch: batchKey,
      section: sanitizeFirebaseKey(entry.section || "ALL"),
      major: extEntry.major ?? null,
      labSection: entry.labSection ?? null,
      day: entry.day,
      date: entry.date ?? null,
      startTime: entry.startTime ?? null,
      endTime: entry.endTime ?? null,
      courseCode: entry.courseCode ?? null,
      courseName: entry.courseName ?? null,
      teacher: entry.teacher ?? null,   // full name from faculty DB, may be null
      teacherInitials: facultyCode,
      facultyCode,                       // V2 field — raw Teacher cell value
      room: entry.room ?? null,
      rawRoom: extEntry.rawRoom ?? entry.room ?? null,
      confidence: typeof entry.confidence === 'number' && !isNaN(entry.confidence) ? entry.confidence : 1,
      status: entry.status,
    };
    // Firebase rejects undefined values — strip every key with undefined
    batchNode.sections[sectionKey]!.classes[classId] = Object.fromEntries(
      Object.entries(payload).filter(([, v]) => v !== undefined)
    ) as unknown as ClassEntry;
  }
  return batches;
}

/* --------------------------- exam routine dates --------------------------- */

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** Parses printed exam dates such as "12/09/2026", "2026-09-12" or "12 September 2026". */
export function parseExamDate(value: string | null | undefined): Date | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;

  const iso = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

  const dmy = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmy) {
    const year = Number(dmy[3]);
    return new Date(year < 100 ? 2000 + year : year, Number(dmy[2]) - 1, Number(dmy[1]));
  }

  const named = raw
    .toLowerCase()
    .match(/(\d{1,2})\s*(?:st|nd|rd|th)?\s*([a-z]+)\.?,?\s*(\d{4})/);
  if (named) {
    const month = MONTHS.findIndex((name) => name.startsWith(named[2]!.slice(0, 3)));
    if (month >= 0) return new Date(Number(named[3]), month, Number(named[1]));
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * When the last exam finishes, as a timestamp. The class routine comes back
 * automatically one minute after this moment.
 */
export function computeExamEndsAt(
  classes: (ClassEntry | DraftClass)[],
): number | null {
  let latest: number | null = null;
  for (const entry of classes) {
    if ("status" in entry && entry.status === "rejected") continue;
    const day = parseExamDate(entry.date);
    if (!day) continue;
    const minutes = timeToMinutes(entry.endTime);
    const end = new Date(day);
    if (minutes === Number.MAX_SAFE_INTEGER) {
      const start = timeToMinutes(entry.startTime);
      end.setHours(23, 59, 0, 0);
      if (start !== Number.MAX_SAFE_INTEGER) {
        end.setHours(0, 0, 0, 0);
        end.setMinutes(start + CLASS_DURATION_MINUTES);
      }
    } else {
      end.setHours(0, 0, 0, 0);
      end.setMinutes(minutes);
    }
    const value = end.getTime();
    if (latest === null || value > latest) latest = value;
  }
  return latest;
}

/** "2026-09-12T12:00" for a datetime-local input. */
export function toDateTimeLocal(timestamp: number | null | undefined): string {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
