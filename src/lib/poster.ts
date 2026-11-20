import type { ClassEntry } from "./types";
import { formatTime, timeToMinutes } from "./normalize";
import { renderStudentRoutinePoster } from "./student-routine-poster";
import { renderFacultyRoutinePoster } from "./faculty-routine-poster";

export { renderStudentRoutinePoster } from "./student-routine-poster";
export { renderFacultyRoutinePoster } from "./faculty-routine-poster";

export interface PosterInput {
  classes: ClassEntry[];
  batch: string;
  section: string;
  semester: string;
  university: string;
  department: string;
  motto: string;
  notice: string;
  effectiveFrom?: string;
  /** When set the poster is a teacher routine instead of a section routine. */
  teacher?: string;
  teacherDetails?: {
    name: string;
    designation: string;
    email: string;
    number: string;
    department: string;
  };
  creditText?: string;
}

export const POSTER_DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export const DAY_STYLE: Record<string, { bg: string; text: string; bar: string }> = {
  Saturday: { bg: "#fde7ee", text: "#c2185b", bar: "#e56a92" },
  Sunday: { bg: "#ffedde", text: "#c05621", bar: "#f0913f" },
  Monday: { bg: "#fff5d6", text: "#a16207", bar: "#e0b13c" },
  Tuesday: { bg: "#dff5e6", text: "#1a7f4b", bar: "#34a05f" },
  Wednesday: { bg: "#dcf1fb", text: "#0e7490", bar: "#2aa3d0" },
  Thursday: { bg: "#dfe9fd", text: "#1d4ed8", bar: "#3b6fe0" },
  Friday: { bg: "#ece4fb", text: "#6d28d9", bar: "#8b5cf6" },
};

export interface PosterSlot {
  label: string;
  start: string | null;
  end: string | null;
}

/** Unique time slots present in the routine, ordered by start time. */
export function posterSlots(classes: ClassEntry[]): PosterSlot[] {
  const map = new Map<string, PosterSlot>();
  for (const entry of classes) {
    const minStart = timeToMinutes(entry.startTime);
    const minEnd = timeToMinutes(entry.endTime);
    const key = `${minStart}|${minEnd}`;
    if (!map.has(key)) {
      map.set(key, {
        label: `${shortTime(entry.startTime)} - ${shortTime(entry.endTime)}`,
        start: entry.startTime,
        end: entry.endTime,
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => timeToMinutes(a.start) - timeToMinutes(b.start),
  );
}

export function shortTime(time: string | null | undefined): string {
  return formatTime(time);
}

export function posterCell(
  classes: ClassEntry[],
  day: string,
  slot: PosterSlot,
): ClassEntry | undefined {
  return posterCells(classes, day, slot)[0];
}

/**
 * Every class in one day/time cell. A section can hold two lab groups
 * (A1 and A2) in the same slot, so a cell can carry more than one class.
 */
export function posterCells(
  classes: ClassEntry[],
  day: string,
  slot: PosterSlot,
): ClassEntry[] {
  const slotMinStart = timeToMinutes(slot.start);
  const slotMinEnd = timeToMinutes(slot.end);
  return classes.filter(
    (entry) =>
      String(entry.day) === day &&
      timeToMinutes(entry.startTime) === slotMinStart &&
      timeToMinutes(entry.endTime) === slotMinEnd,
  );
}

/** "SE 212" or "SE 212 (A1)" when the class belongs to a lab group. */
export function courseLabel(entry: ClassEntry): string {
  let code = entry.courseCode ?? "—";
  if (entry.major) {
    code = `${code} [${entry.major}]`;
  }
  return entry.labSection ? `${code} (${entry.section}${entry.labSection})` : code;
}

/**
 * Main routine poster entrypoint. Dispatches between student routine poster
 * and faculty routine poster matching the user's reference HTML files down to every pixel.
 */
export async function renderRoutinePoster(
  input: PosterInput & { logoUrl?: string }
): Promise<HTMLCanvasElement> {
  if (input.teacher) {
    return renderFacultyRoutinePoster(input);
  }
  return renderStudentRoutinePoster(input);
}
