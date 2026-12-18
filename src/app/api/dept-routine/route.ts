import { NextRequest, NextResponse } from "next/server";
import type { ClassEntry, Teacher } from "@/lib/types";

const UPSTREAM_BASE_URL = "https://routine.diuhub.bd/";
const UPSTREAM_ACTION_URL = "https://routine.diuhub.bd/routine";
const UPSTREAM_ACTION_ID = "700a100e2f04f8265c17986658ec47e25bf3149474";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface DeptMeta {
  id: string;
  code: string;
  name: string;
  routineVersion: string | null;
  entryCount: number;
  directory: Record<string, string[]>;
  batchIdByName: Record<string, string>;
  sectionIdByBatchAndName: Record<string, Record<string, string>>;
}

let cachedMetaByCode: Record<string, DeptMeta> | null = null;
let metaCacheTime = 0;
const META_TTL_MS = 15 * 60 * 1000;

interface CachedSectionPayload {
  classes: ClassEntry[];
  faculty: Teacher[];
  timestamp: number;
}

const sectionEntriesCache = new Map<string, CachedSectionPayload>();
const SECTION_TTL_MS = 5 * 60 * 1000;

function baseSectionName(secName: string): string {
  const upper = secName.trim().toUpperCase();
  // Collapse lab sub-sections such as A1, A2, B1, B2, 65_A1 into their parent section (A, B, 65_A)
  return upper.replace(/^([A-Z0-9_-]*[A-Z])\d+$/, "$1");
}

function initialsFromName(name: string): string {
  const cleaned = name.replace(/\([^)]*\)/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  return words
    .filter((w) => !/^(mr|mrs|ms|md|dr|prof|professor|engr)\.?$/i.test(w))
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 4);
}

function extractJsonArrayAfter(text: string, marker: string): any[] {
  const idx = text.indexOf(marker);
  if (idx === -1) return [];
  const start = text.indexOf("[", idx);
  if (start === -1) return [];
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === "\\") {
      esc = true;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (ch === "[") depth++;
    else if (ch === "]") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function unescapeRscPayload(html: string): string {
  const parts: string[] = [];
  const re = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      parts.push(JSON.parse(`"${m[1]}"`));
    } catch {
      parts.push(m[1].replace(/\\"/g, '"'));
    }
  }
  return parts.join("\n");
}

async function getDepartmentsMeta(): Promise<Record<string, DeptMeta>> {
  if (cachedMetaByCode && Date.now() - metaCacheTime < META_TTL_MS) {
    return cachedMetaByCode;
  }

  const res = await fetch(UPSTREAM_BASE_URL, {
    headers: {
      "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
      Accept: "text/html",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    return cachedMetaByCode || {};
  }

  const html = await res.text();
  const payload = unescapeRscPayload(html);

  const departments = extractJsonArrayAfter(payload, '"departments":[');
  const batches = extractJsonArrayAfter(payload, '"batches":[');
  const sections = extractJsonArrayAfter(payload, '"sections":[');

  const byDeptId: Record<string, DeptMeta> = {};
  const byCode: Record<string, DeptMeta> = {};

  for (const d of departments) {
    if (!d?.id || !d?.code) continue;
    const code = String(d.code).trim().toLowerCase();
    const meta: DeptMeta = {
      id: String(d.id),
      code,
      name: String(d.name || d.code),
      routineVersion: d.routineVersion ? String(d.routineVersion) : null,
      entryCount: Number(d._count?.routineEntries || 0),
      directory: {},
      batchIdByName: {},
      sectionIdByBatchAndName: {},
    };
    byDeptId[meta.id] = meta;
    byCode[code] = meta;
  }

  const batchNameById: Record<string, string> = {};
  for (const b of batches) {
    const meta = byDeptId[b?.departmentId];
    if (!meta || !b?.id || !b?.name) continue;
    const bName = String(b.name).trim();
    batchNameById[b.id] = bName;
    meta.batchIdByName[bName] = String(b.id);
    if (!meta.directory[bName]) meta.directory[bName] = [];
    if (!meta.sectionIdByBatchAndName[bName]) meta.sectionIdByBatchAndName[bName] = {};
  }

  for (const s of sections) {
    const meta = byDeptId[s?.departmentId];
    if (!meta || !s?.id || !s?.name || !s?.batchId) continue;
    const bName = batchNameById[s.batchId];
    if (!bName) continue;
    const rawName = String(s.name).trim().toUpperCase();
    const baseName = baseSectionName(rawName);

    if (!meta.directory[bName].includes(baseName)) {
      meta.directory[bName].push(baseName);
    }

    // Prefer exact parent section ID (e.g. "A") over lab sub-section IDs ("A1", "A2")
    if (
      rawName === baseName ||
      !meta.sectionIdByBatchAndName[bName][baseName]
    ) {
      meta.sectionIdByBatchAndName[bName][baseName] = String(s.id);
    }
  }

  for (const meta of Object.values(byCode)) {
    const sortedDir: Record<string, string[]> = {};
    const sortedBatchKeys = Object.keys(meta.directory)
      .filter((b) => meta.directory[b].length > 0)
      .sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0));
    for (const bk of sortedBatchKeys) {
      sortedDir[bk] = [...meta.directory[bk]].sort((a, b) => a.localeCompare(b));
    }
    meta.directory = sortedDir;
  }

  cachedMetaByCode = byCode;
  metaCacheTime = Date.now();
  return byCode;
}

function minsToHHMM(mins: unknown): string | null {
  if (typeof mins !== "number" || !Number.isFinite(mins)) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawDeptParam = (searchParams.get("dept") || "").trim().toLowerCase();
    const deptParam =
      rawDeptParam === "english"
        ? "eng"
        : rawDeptParam === "journalism"
        ? "jmc"
        : rawDeptParam;
    const batchParam = (searchParams.get("batch") || "").trim();
    const rawSectionParam = (searchParams.get("section") || "").trim().toUpperCase();
    const sectionParam = rawSectionParam ? baseSectionName(rawSectionParam) : "";

    if (!deptParam) {
      return NextResponse.json(
        { success: false, error: "Missing dept parameter" },
        { status: 400 }
      );
    }

    const metaMap = await getDepartmentsMeta();

    // Summary mode: combined batch & section counts for all live extra departments
    if (deptParam === "summary") {
      const targetDepts = ["nfe", "eng", "ags", "bph", "mct", "jmc"];
      let batches = 0;
      let sections = 0;
      for (const code of targetDepts) {
        const m = metaMap[code];
        if (!m) continue;
        const bKeys = Object.keys(m.directory);
        batches += bKeys.length;
        for (const bk of bKeys) {
          sections += (m.directory[bk] || []).length;
        }
      }
      return NextResponse.json(
        { success: true, batches, sections },
        {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    const meta = metaMap[deptParam];
    if (!meta) {
      return NextResponse.json(
        { success: false, error: "Department routine not found" },
        { status: 404 }
      );
    }

    // Directory-only mode
    if (!batchParam || !sectionParam) {
      return NextResponse.json(
        {
          success: true,
          dept: meta.code.toUpperCase(),
          version: meta.routineVersion,
          totalEntries: meta.entryCount,
          batches: Object.keys(meta.directory),
          directory: meta.directory,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
          },
        }
      );
    }

    const batchId = meta.batchIdByName[batchParam];
    const sectionId = meta.sectionIdByBatchAndName[batchParam]?.[sectionParam];
    const availableSections = meta.directory[batchParam] || [];

    if (!batchId || !sectionId) {
      return NextResponse.json({
        success: true,
        dept: meta.code.toUpperCase(),
        version: meta.routineVersion,
        availableSections,
        classes: [],
        faculty: [],
      });
    }

    const cacheKey = `${meta.code}:${batchParam}:${sectionParam}`;
    const cachedSec = sectionEntriesCache.get(cacheKey);
    if (cachedSec && Date.now() - cachedSec.timestamp < SECTION_TTL_MS) {
      return NextResponse.json({
        success: true,
        dept: meta.code.toUpperCase(),
        version: meta.routineVersion,
        availableSections,
        classes: cachedSec.classes,
        faculty: cachedSec.faculty,
      });
    }

    const actionRes = await fetch(UPSTREAM_ACTION_URL, {
      method: "POST",
      headers: {
        "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
        Accept: "text/x-component",
        "Content-Type": "text/plain;charset=UTF-8",
        "Next-Action": UPSTREAM_ACTION_ID,
        Origin: "https://routine.diuhub.bd",
        Referer: "https://routine.diuhub.bd/routine",
      },
      body: JSON.stringify([meta.id, batchId, sectionId]),
      cache: "no-store",
    });

    if (!actionRes.ok) {
      return NextResponse.json(
        { success: false, error: "Routine service temporarily unavailable" },
        { status: 502 }
      );
    }

    const rscText = await actionRes.text();
    const rawEntries = extractJsonArrayAfter(rscText, '"allEntries":[');

    const seenEntryIds = new Set<string>();
    const facultyByKey = new Map<string, Teacher>();
    const classes: (ClassEntry & { batch: string; section: string })[] = [];

    rawEntries.forEach((e: any, idx: number) => {
      const entryId = String(e?.id || `${idx}_${e?.weekday}_${e?.startTime}`);
      if (seenEntryIds.has(entryId)) return;
      seenEntryIds.add(entryId);

      const day =
        typeof e?.weekday === "number" && WEEKDAYS[e.weekday]
          ? WEEKDAYS[e.weekday]
          : "Sunday";

      const courseCode = e?.course?.code ? String(e.course.code).trim() : null;
      const courseName = e?.course?.title ? String(e.course.title).trim() : null;

      const teacherName = e?.teacher?.name ? String(e.teacher.name).trim() : null;
      const rawInitials = e?.teacher?.initials
        ? String(e.teacher.initials).trim().toUpperCase()
        : "";
      const teacherInitials =
        rawInitials || (teacherName ? initialsFromName(teacherName) : "") || null;

      const roomName = e?.room?.name ? String(e.room.name).trim() : null;

      // Determine whether this entry belongs to a lab sub-section (e.g. A1, A2)
      const entrySecNames: string[] = [];
      if (Array.isArray(e?.sections)) {
        for (const s of e.sections) {
          if (s?.name) entrySecNames.push(String(s.name).trim().toUpperCase());
        }
      }
      if (e?.section?.name) {
        entrySecNames.push(String(e.section.name).trim().toUpperCase());
      }
      const matchedSub = entrySecNames.find(
        (sn) => sn !== sectionParam && baseSectionName(sn) === sectionParam
      );
      const labSection = matchedSub || null;

      if (teacherName && teacherInitials) {
        const facKey = `${meta.code}:${teacherInitials}`;
        if (!facultyByKey.has(facKey)) {
          facultyByKey.set(facKey, {
            id: `fac_${meta.code}_${teacherInitials.toLowerCase()}`,
            name: teacherName,
            initial: teacherInitials,
            email: e?.teacher?.email ? String(e.teacher.email).trim() : undefined,
            number: e?.teacher?.phone ? String(e.teacher.phone).trim() : undefined,
            designation: e?.teacher?.designation
              ? String(e.teacher.designation).trim()
              : undefined,
            department: meta.code.toUpperCase(),
            active: true,
            imageUrl: e?.teacher?.avatar ? String(e.teacher.avatar).trim() : undefined,
          });
        }
      }

      classes.push({
        id: `rt_${meta.code}_${batchParam}_${sectionParam}_${idx}`,
        day,
        startTime: minsToHHMM(e?.startTime),
        endTime: minsToHHMM(e?.endTime),
        courseCode,
        courseName,
        teacher: teacherName,
        teacherInitials,
        facultyCode: teacherInitials,
        room: roomName,
        rawRoom: roomName,
        batch: batchParam,
        section: sectionParam,
        labSection,
        department: meta.code.toUpperCase(),
        isCounseling: false,
        raw: {
          class: roomName || "",
          course: courseCode || "",
          teacher: teacherInitials || teacherName || "",
        },
      });
    });

    const faculty = Array.from(facultyByKey.values());
    sectionEntriesCache.set(cacheKey, {
      classes,
      faculty,
      timestamp: Date.now(),
    });

    return NextResponse.json(
      {
        success: true,
        dept: meta.code.toUpperCase(),
        version: meta.routineVersion,
        availableSections,
        classes,
        faculty,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load routine data" },
      { status: 500 }
    );
  }
}
