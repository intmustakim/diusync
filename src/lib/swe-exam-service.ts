import type { SweExamApiItem } from "@/hooks/use-swe-exam";

const BASE_URL = "https://exam-management.swediu.xyz";

// Browser headers to mimic Microsoft Edge on Windows 11
const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
  Accept: "text/x-component, text/html, application/xhtml+xml, */*",
  "Accept-Language": "en-US,en;q=0.9",
  RSC: "1",
  Referer: "https://exam-management.swediu.xyz/",
  "Sec-Ch-Ua": '"Chromium";v="130", "Microsoft Edge";v="130", "Not?A_Brand";v="99"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "empty",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "same-origin",
};

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const seatplanCache = new Map<string, CacheEntry<SweExamApiItem[]>>();
let subjectsCache: CacheEntry<any[]> | null = null;

const CACHE_TTL_SEATPLAN = 120 * 1000; // 2 minutes
const CACHE_TTL_SUBJECTS = 300 * 1000; // 5 minutes

function findKeyInObj(obj: any, key: string): any {
  if (!obj || typeof obj !== "object") return null;
  if (key in obj) return obj[key];
  for (const val of Object.values(obj)) {
    const found = findKeyInObj(val, key);
    if (found) return found;
  }
  return null;
}

function parseRscOrHtml(text: string): { slip: any; subjects: any } {
  let slip: any = null;
  let subjects: any = null;

  // 1. Try parsing RSC flight lines directly
  const lines = text.split("\n");
  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    try {
      const data = JSON.parse(line.slice(colonIdx + 1));
      if (!slip) slip = findKeyInObj(data, "slip");
      if (!subjects) subjects = findKeyInObj(data, "subjects");
    } catch {
      // ignore unparseable chunk lines
    }
  }

  // 2. Fallback: Parse HTML self.__next_f pushes if RSC line split was insufficient
  if (!slip || !subjects) {
    const nextFRegex = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g;
    let match: RegExpExecArray | null;
    let combined = "";
    while ((match = nextFRegex.exec(text)) !== null) {
      try {
        combined += JSON.parse(`"${match[1]}"`);
      } catch {
        combined += match[1];
      }
    }
    if (combined) {
      const combinedLines = combined.split("\n");
      for (const line of combinedLines) {
        const colonIdx = line.indexOf(":");
        if (colonIdx === -1) continue;
        try {
          const data = JSON.parse(line.slice(colonIdx + 1));
          if (!slip) slip = findKeyInObj(data, "slip");
          if (!subjects) subjects = findKeyInObj(data, "subjects");
        } catch {
          // ignore
        }
      }
    }
  }

  return { slip, subjects };
}

function normalizeSweSection(section: string): string {
  const raw = (section || "48_A").trim();
  const majorMatch = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (majorMatch) {
    const base = majorMatch[1].trim().replace(/[\s-]+/g, "_").toUpperCase();
    const majorRaw = majorMatch[2].trim();
    const majorFixed = majorRaw
      .replace(/\bnon[\s-]*major\b/i, "Non Major")
      .replace(/\bcs\s+major\b/i, "CS Major")
      .replace(/\bds\s+major\b/i, "DS Major")
      .replace(/\bst\s+major\b/i, "ST Major")
      .replace(/\bmajor\b/i, "Major");
    return `${base} (${majorFixed})`;
  }
  return raw.replace(/[\s-]+/g, "_").toUpperCase();
}

function attachSlipMetadata(slip: any): SweExamApiItem[] {
  const semesterRaw = typeof slip?.semester === "string" ? slip.semester : "";
  const isFinal = semesterRaw.toLowerCase().includes("final");
  const semesterName = semesterRaw.split("·")[0]?.trim() || "Fall 2026";
  const groups = Array.isArray(slip?.groups) ? slip.groups : [];
  return groups.map((g: any) => ({
    ...g,
    exam: g.exam || {
      type: isFinal ? "final" : "mid",
      semester: semesterName,
    },
  }));
}

export async function getSweSeatplan(section: string): Promise<SweExamApiItem[]> {
  const norm = normalizeSweSection(section);
  const cached = seatplanCache.get(norm);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_SEATPLAN) {
    return cached.data;
  }

  const url = `${BASE_URL}/seatplan?section=${encodeURIComponent(norm)}`;
  const res = await fetch(url, {
    headers: BROWSER_HEADERS,
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`Failed to load seatplan from upstream: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  const { slip, subjects } = parseRscOrHtml(text);

  // If subjects were discovered in this payload, cache them as well
  if (Array.isArray(subjects) && subjects.length > 0) {
    subjectsCache = {
      data: subjects,
      timestamp: Date.now(),
    };
  }

  const groups: SweExamApiItem[] = attachSlipMetadata(slip);
  seatplanCache.set(norm, {
    data: groups,
    timestamp: Date.now(),
  });

  return groups;
}

export async function getSweSubjects(): Promise<any[]> {
  if (subjectsCache && Date.now() - subjectsCache.timestamp < CACHE_TTL_SUBJECTS) {
    return subjectsCache.data;
  }

  // Fetch using default section to get subjects catalog
  const url = `${BASE_URL}/seatplan?section=48_K`;
  const res = await fetch(url, {
    headers: BROWSER_HEADERS,
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`Failed to load subjects from upstream: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  const { subjects, slip } = parseRscOrHtml(text);

  const groups = attachSlipMetadata(slip);
  if (groups.length > 0) {
    seatplanCache.set("48_K", {
      data: groups,
      timestamp: Date.now(),
    });
  }

  const list = Array.isArray(subjects) ? subjects : [];
  if (list.length > 0) {
    subjectsCache = {
      data: list,
      timestamp: Date.now(),
    };
  }

  return list;
}
