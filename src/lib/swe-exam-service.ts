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

export interface SweRoutineRow {
  batch: string;
  date: string;
  dayLabel: string;
  slot: string;
  slotTime: string;
  code: string;
  title: string;
}

export interface SweRoutineCatalog {
  term: string;
  semester: string;
  examType: "mid" | "final";
  byBatch: Record<string, SweRoutineRow[]>;
}

const seatplanCache = new Map<string, CacheEntry<SweExamApiItem[]>>();
let subjectsCache: CacheEntry<any[]> | null = null;
let routineCatalogCache: CacheEntry<SweRoutineCatalog> | null = null;

const CACHE_TTL_SEATPLAN = 120 * 1000; // 2 minutes
const CACHE_TTL_SUBJECTS = 300 * 1000; // 5 minutes
const CACHE_TTL_ROUTINE = 120 * 1000; // 2 minutes

function findKeyInObj(obj: any, key: string): any {
  if (!obj || typeof obj !== "object") return null;
  if (key in obj) return obj[key];
  for (const val of Object.values(obj)) {
    const found = findKeyInObj(val, key);
    if (found) return found;
  }
  return null;
}

function buildRscChunkMap(text: string): Map<string, any> {
  const chunks = new Map<string, any>();

  const ingestLines = (raw: string) => {
    for (const line of raw.split("\n")) {
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const chunkId = line.slice(0, colonIdx).trim();
      if (!chunkId) continue;
      try {
        chunks.set(chunkId, JSON.parse(line.slice(colonIdx + 1)));
      } catch {
        // ignore unparseable chunk lines
      }
    }
  };

  ingestLines(text);

  if (chunks.size === 0) {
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
    if (combined) ingestLines(combined);
  }

  return chunks;
}

function resolveRscRef(val: any, chunks: Map<string, any>, depth = 0): any {
  if (depth > 35) return val;
  if (typeof val === "string" && /^\$L?[0-9a-f]+$/i.test(val)) {
    const key = val.startsWith("$L") ? val.slice(2) : val.slice(1);
    if (chunks.has(key)) {
      return resolveRscRef(chunks.get(key), chunks, depth + 1);
    }
  }
  if (Array.isArray(val)) {
    return val.map((item) => resolveRscRef(item, chunks, depth + 1));
  }
  if (val && typeof val === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = resolveRscRef(v, chunks, depth + 1);
    }
    return out;
  }
  return val;
}

function extractRscText(node: any): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    if (node[0] === "$" && node.length >= 4) {
      return extractRscText(node[3]?.children);
    }
    return node.map(extractRscText).join("");
  }
  if (typeof node === "object" && node.children) {
    return extractRscText(node.children);
  }
  return "";
}

function parseRscOrHtml(text: string): { slip: any; subjects: any } {
  let slip: any = null;
  let subjects: any = null;
  const chunks = buildRscChunkMap(text);

  for (const data of chunks.values()) {
    if (!slip) slip = findKeyInObj(data, "slip");
    if (!subjects) subjects = findKeyInObj(data, "subjects");
    if (slip && subjects) break;
  }

  return { slip, subjects };
}

function parseTermString(rawTerm: string): {
  term: string;
  semester: string;
  examType: "mid" | "final";
} {
  const clean = (rawTerm || "").trim();
  const examType: "mid" | "final" = clean.toLowerCase().includes("final") ? "final" : "mid";
  const semester = clean.split(/[·—-]/)[0]?.trim() || "Fall 2026";
  return { term: clean || `${semester} · ${examType === "final" ? "Final Exam" : "Mid Exam"}`, semester, examType };
}

function normalizeTermCompare(raw: string | undefined | null): string {
  return (raw || "")
    .toLowerCase()
    .replace(/[·—-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function getSweRoutineCatalog(): Promise<SweRoutineCatalog> {
  if (routineCatalogCache && Date.now() - routineCatalogCache.timestamp < CACHE_TTL_ROUTINE) {
    return routineCatalogCache.data;
  }

  const res = await fetch(`${BASE_URL}/routine`, {
    headers: BROWSER_HEADERS,
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`Failed to load routine from upstream: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  const chunks = buildRscChunkMap(text);

  let rawTerm = "";
  const byBatch: Record<string, SweRoutineRow[]> = {};

  const collectSections = (node: any) => {
    if (!node) return;
    if (Array.isArray(node)) {
      if (node[0] === "$" && node[1] === "p" && typeof node[3]?.children === "string") {
        const txt = node[3].children.trim();
        if (/(Spring|Summer|Fall)\s+\d{4}/i.test(txt) && /Exam/i.test(txt) && !rawTerm) {
          rawTerm = txt;
        }
      }
      if (node[0] === "$" && node[1] === "section" && typeof node[2] === "string") {
        const sectionKey = node[2].trim();
        const batchMatch = sectionKey.match(/^(?:Batch\s*-?\s*)?(\d+)$/i);
        if (!batchMatch) {
          if (node[3]?.children) collectSections(node[3].children);
          return;
        }
        const batchNum = batchMatch[1];

        const rows: SweRoutineRow[] = [];
        const collectTrs = (inner: any) => {
          if (!inner) return;
          if (Array.isArray(inner)) {
            if (inner[0] === "$" && inner[1] === "tr" && Array.isArray(inner[3]?.children)) {
              const tds = inner[3].children.filter((c: any) => Array.isArray(c) && c[1] === "td");
              if (tds.length >= 5) {
                const date = extractRscText(tds[0]).trim();
                const dayLabel = extractRscText(tds[1]).trim();
                const slot = extractRscText(tds[2]).trim();
                const slotTime = extractRscText(tds[3]).trim();
                const courseChildren = tds[4]?.[3]?.children;
                const codeRaw = Array.isArray(courseChildren)
                  ? extractRscText(courseChildren[0]).trim()
                  : extractRscText(tds[4]).trim();
                const titleRaw = Array.isArray(courseChildren)
                  ? extractRscText(courseChildren.slice(1)).trim()
                  : "";
                if (date && codeRaw) {
                  rows.push({
                    batch: batchNum,
                    date,
                    dayLabel,
                    slot,
                    slotTime,
                    code: codeRaw.replace(/\s+/g, ""),
                    title: titleRaw,
                  });
                }
              }
              return;
            }
            inner.forEach(collectTrs);
          } else if (typeof inner === "object" && inner.children) {
            collectTrs(inner.children);
          }
        };
        collectTrs(node);
        if (rows.length > 0 && !byBatch[batchNum]) {
          byBatch[batchNum] = rows;
        }
        return;
      }
      node.forEach(collectSections);
    } else if (typeof node === "object" && node.children) {
      collectSections(node.children);
    }
  };

  for (const val of chunks.values()) {
    const serialized = JSON.stringify(val);
    if (/Batch\s*-?\s*\d+/i.test(serialized)) {
      const resolved = resolveRscRef(val, chunks);
      collectSections(resolved);
    }
  }

  const parsedTerm = parseTermString(rawTerm);
  const catalog: SweRoutineCatalog = {
    ...parsedTerm,
    byBatch,
  };

  if (Object.keys(byBatch).length > 0) {
    routineCatalogCache = {
      data: catalog,
      timestamp: Date.now(),
    };
  }

  return catalog;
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

function extractBatchFromSection(normSection: string): string {
  const m = normSection.match(/^(\d+)/);
  return m ? m[1] : "";
}

function extractMajorTag(normSection: string): string | null {
  const m = normSection.match(/\(([^)]+)\)/);
  if (!m) return null;
  const clean = m[1].trim();
  if (/non\s*major/i.test(clean)) return "Non Major";
  return clean.replace(/\s+major/i, " Major");
}

function attachSlipMetadata(slip: any): SweExamApiItem[] {
  const parsed = parseTermString(typeof slip?.semester === "string" ? slip.semester : "");
  const groups = Array.isArray(slip?.groups) ? slip.groups : [];
  return groups.map((g: any) => ({
    ...g,
    seatPlanLive: true,
    exam: g.exam || {
      type: parsed.examType,
      semester: parsed.semester,
    },
  }));
}

function buildPendingRoutineItems(
  normSection: string,
  routineCatalog: SweRoutineCatalog,
  subjects: any[]
): SweExamApiItem[] {
  const batchNum = extractBatchFromSection(normSection);
  const batchRows = routineCatalog.byBatch[batchNum] || [];
  if (batchRows.length === 0) return [];

  const majorTag = extractMajorTag(normSection);
  const filteredRows =
    majorTag && majorTag !== "Non Major"
      ? batchRows.filter((row) => {
          const titleHasMajor = /\((CS|DS|RE|ST)\s+Major\)/i.test(row.title);
          if (!titleHasMajor) return true;
          return row.title.toLowerCase().includes(`(${majorTag.toLowerCase()})`);
        })
      : batchRows;

  // Lookup teacher initials per course from subjects catalog when available
  const teacherByCourseCode = new Map<string, string>();
  for (const subj of subjects) {
    const codeKey = String(subj?.code || "").replace(/\s+/g, "").toUpperCase();
    if (!codeKey) continue;
    const tbs = subj?.teacherBySection?.[normSection];
    if (Array.isArray(tbs) && tbs.length > 0) {
      teacherByCourseCode.set(codeKey, tbs.join(", "));
    }
  }

  return filteredRows.map((row) => {
    const codeKey = row.code.replace(/\s+/g, "").toUpperCase();
    const teacher = teacherByCourseCode.get(codeKey);
    return {
      date: row.date,
      slot: row.slot,
      slotTime: row.slotTime,
      sections: [normSection],
      code: row.code,
      title: row.title,
      teacher,
      exam: {
        type: routineCatalog.examType,
        semester: routineCatalog.semester,
      },
      rooms: [],
      seatPlanLive: false,
      seatPlanStatus: `Seat plan for ${routineCatalog.term} has not been published yet.`,
    };
  });
}

export async function getSweSeatplan(section: string): Promise<SweExamApiItem[]> {
  const norm = normalizeSweSection(section);
  const cached = seatplanCache.get(norm);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_SEATPLAN) {
    return cached.data;
  }

  const seatplanUrl = `${BASE_URL}/seatplan?section=${encodeURIComponent(norm)}`;
  const [seatplanRes, routineCatalog] = await Promise.all([
    fetch(seatplanUrl, {
      headers: BROWSER_HEADERS,
      next: { revalidate: 60 },
    }),
    getSweRoutineCatalog().catch(() => null),
  ]);

  let slip: any = null;
  let subjects: any = subjectsCache?.data || [];

  if (seatplanRes.ok) {
    const text = await seatplanRes.text();
    const parsed = parseRscOrHtml(text);
    slip = parsed.slip;
    if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
      subjects = parsed.subjects;
      subjectsCache = {
        data: parsed.subjects,
        timestamp: Date.now(),
      };
    }
  }

  const seatplanGroups = attachSlipMetadata(slip);
  const batchNum = extractBatchFromSection(norm);
  const batchRoutineRows = routineCatalog?.byBatch?.[batchNum] || [];

  let finalItems: SweExamApiItem[] = seatplanGroups;

  if (routineCatalog && batchRoutineRows.length > 0) {
    const routineDates = new Set(batchRoutineRows.map((r) => r.date));
    const seatplanTermNorm = normalizeTermCompare(slip?.semester);
    const routineTermNorm = normalizeTermCompare(routineCatalog.term);

    const termsMatch = Boolean(seatplanTermNorm && routineTermNorm && seatplanTermNorm === routineTermNorm);
    const datesOverlap = seatplanGroups.some((g) => g.date && routineDates.has(g.date));

    // Only show seat plan rooms when the seat plan matches the active updated routine!
    if (!termsMatch && !datesOverlap) {
      finalItems = buildPendingRoutineItems(norm, routineCatalog, subjects);
    } else {
      // Filter out stale/orphan seatplan entries whose date is NOT in the official batch routine
      const normalizeCode = (c: string | undefined) =>
        String(c || "").replace(/\s+/g, "").toUpperCase();

      const validGroups = seatplanGroups
        .filter((g) => g.date && routineDates.has(g.date))
        .map((g) => {
          const matchRow =
            batchRoutineRows.find(
              (r) => r.date === g.date && normalizeCode(r.code) === normalizeCode(g.code)
            ) || batchRoutineRows.find((r) => r.date === g.date);
          if (!matchRow) return g;
          return {
            ...g,
            slot: g.slot || matchRow.slot,
            slotTime: g.slotTime || matchRow.slotTime,
            title: g.title || matchRow.title,
          };
        });

      // Ensure any routine exam not yet in seatplan still appears as pending
      const pendingItems = buildPendingRoutineItems(norm, routineCatalog, subjects);
      const existingKeys = new Set(
        validGroups.map((g) => `${g.date}__${normalizeCode(g.code)}`)
      );
      const missingPending = pendingItems.filter(
        (p) => !existingKeys.has(`${p.date}__${normalizeCode(p.code)}`)
      );

      finalItems = [...validGroups, ...missingPending].sort((a, b) =>
        (a.date || "").localeCompare(b.date || "")
      );
    }
  } else if (!seatplanRes.ok && routineCatalog) {
    finalItems = buildPendingRoutineItems(norm, routineCatalog, subjects);
  }

  seatplanCache.set(norm, {
    data: finalItems,
    timestamp: Date.now(),
  });

  return finalItems;
}

export async function getSweExamMeta(): Promise<{
  term: string;
  semester: string;
  examType: "mid" | "final";
}> {
  const catalog = await getSweRoutineCatalog();
  return {
    term: catalog.term,
    semester: catalog.semester,
    examType: catalog.examType,
  };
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
  const { subjects } = parseRscOrHtml(text);

  const list = Array.isArray(subjects) ? subjects : [];
  if (list.length > 0) {
    subjectsCache = {
      data: list,
      timestamp: Date.now(),
    };
  }

  return list;
}
