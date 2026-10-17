import { DAY_ORDER, type DayName } from "./types";

export interface ParsedQuery {
  batch: string | null;
  section: string | null;
  raw: string;
}

/**
 * Robust parser: "48K", "48-k", "SWE 48 Section K", "Batch 48 K routine" -> { batch: 48, section: K }
 */
export function parseSearchQuery(input: string): ParsedQuery {
  const raw = input ?? "";
  let s = raw.toLowerCase();

  s = s
    .replace(/software\s*engineering/g, " ")
    .replace(/\bswe\b/g, " ")
    .replace(/\bbatch\b/g, " ")
    .replace(/\bsection\b/g, " ")
    .replace(/\bsec\b/g, " ")
    .replace(/\broutine\b/g, " ")
    .replace(/\bclass\b/g, " ")
    .replace(/\bexam\b/g, " ")
    .replace(/\bexams\b/g, " ")
    .replace(/[-_/.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const compact = s.replace(/\s+/g, "");
  const m = compact.match(/^(\d{1,3})([a-z]{1,5})?$/);
  if (m) {
    return {
      batch: m[1] ?? null,
      section: m[2] ? m[2].toUpperCase() : null,
      raw,
    };
  }

  const batchMatch = compact.match(/(\d{1,3})/);
  const sectionMatch = compact.replace(/\d+/g, "").match(/([a-z]{1,5})/);
  return {
    batch: batchMatch ? (batchMatch[1] ?? null) : null,
    section: sectionMatch && sectionMatch[1] ? sectionMatch[1].toUpperCase() : null,
    raw,
  };
}

const DAY_ALIASES: Record<string, DayName> = {
  sun: "Sunday",
  sunday: "Sunday",
  mon: "Monday",
  monday: "Monday",
  tue: "Tuesday",
  tues: "Tuesday",
  tuesday: "Tuesday",
  wed: "Wednesday",
  weds: "Wednesday",
  wednesday: "Wednesday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  thursday: "Thursday",
  fri: "Friday",
  friday: "Friday",
  sat: "Saturday",
  saturday: "Saturday",
};

export function normalizeDay(day: string | null | undefined): DayName | null {
  if (!day) return null;
  const key = day.trim().toLowerCase().replace(/[^a-z]/g, "");
  return DAY_ALIASES[key] ?? null;
}

/** "10:00 AM" | "10.00am" | "13:00" -> minutes since midnight. */
export function timeToMinutes(time: string | null | undefined): number {
  if (!time) return Number.MAX_SAFE_INTEGER;
  const t = time.trim().toLowerCase().replace(/\./g, ":");
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!m) return Number.MAX_SAFE_INTEGER;
  let hours = parseInt(m[1] ?? "0", 10);
  const minutes = parseInt(m[2] ?? "0", 10);
  const suffix = m[3];
  if (suffix === "pm" && hours < 12) hours += 12;
  if (suffix === "am" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "—";
  const minutes = timeToMinutes(time);
  if (minutes === Number.MAX_SAFE_INTEGER) return time;
  const h24 = Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, "0");
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${suffix}`;
}

export function dayIndex(day: string | null | undefined): number {
  const d = normalizeDay(day ?? null);
  if (!d) return 99;
  return DAY_ORDER.indexOf(d);
}

const JS_DAYS: DayName[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function todayName(): DayName {
  return JS_DAYS[new Date().getDay()] as DayName;
}

export function sortSections(sections: string[]): string[] {
  return [...sections].sort((a, b) =>
    a.length === b.length ? a.localeCompare(b) : a.length - b.length,
  );
}

export function sortBatches(batches: string[]): string[] {
  return [...batches].sort((a, b) => Number(a) - Number(b));
}
