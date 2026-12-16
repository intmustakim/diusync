import { NextRequest, NextResponse } from "next/server";
import type { ClassEntry } from "@/lib/types";

const DIUHUB_HOME_URL = "https://routine.diuhub.bd/";
const DIUHUB_ROUTINE_URL = "https://routine.diuhub.bd/routine";
const DEFAULT_ACTION_ID = "700a100e2f04f8265c17986658ec47e25bf3149474";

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

const sectionEntriesCache = new Map<
  string,
  { classes: ClassEntry[]; timestamp: number }
>();
const SECTION_TTL_MS = 5 * 60 * 1000;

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
  // Next.js flight chunks inside <script>self.__next_f.push([1,"..."])</script>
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

async function getDiuhubDepartmentsMeta(): Promise<Record<string, DeptMeta>> {
  if (cachedMetaByCode && Date.now() - metaCacheTime < META_TTL_MS) {
    return cachedMetaByCode;
  }

  const res = await fetch(DIUHUB_HOME_URL, {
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
    const sName = String(s.name).trim().toUpperCase();
    if (!meta.directory[bName].includes(sName)) {
      meta.directory[bName].push(sName);
    }
    meta.sectionIdByBatchAndName[bName][sName] = String(s.id);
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
    const deptParam = (searchParams.get("dept") || "").trim().toLowerCase();
    const batchParam = (searchParams.get("batch") || "").trim();
    const sectionParam = (searchParams.get("section") || "").trim().toUpperCase();

    if (!deptParam) {
      return NextResponse.json(
        { success: false, error: "Missing dept parameter" },
        { status: 400 }
      );
    }

    const metaMap = await getDiuhubDepartmentsMeta();
    const meta = metaMap[deptParam];
    if (!meta) {
      return NextResponse.json(
        { success: false, error: `Department '${deptParam}' not found on DIUHub` },
        { status: 404 }
      );
    }

    // Directory-only mode
    if (!batchParam || !sectionParam) {
      return NextResponse.json({
        success: true,
        dept: meta.code.toUpperCase(),
        version: meta.routineVersion,
        totalEntries: meta.entryCount,
        batches: Object.keys(meta.directory),
        directory: meta.directory,
      });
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
      });
    }

    const actionRes = await fetch(DIUHUB_ROUTINE_URL, {
      method: "POST",
      headers: {
        "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
        Accept: "text/x-component",
        "Content-Type": "text/plain;charset=UTF-8",
        "Next-Action": DEFAULT_ACTION_ID,
        Origin: "https://routine.diuhub.bd",
        Referer: "https://routine.diuhub.bd/routine",
      },
      body: JSON.stringify([meta.id, batchId, sectionId]),
      cache: "no-store",
    });

    if (!actionRes.ok) {
      return NextResponse.json(
        { success: false, error: `DIUHub returned ${actionRes.status}` },
        { status: 502 }
      );
    }

    const rscText = await actionRes.text();
    const rawEntries = extractJsonArrayAfter(rscText, '"allEntries":[');

    const classes: (ClassEntry & { batch: string; section: string })[] = rawEntries.map(
      (e: any, idx: number) => {
        const day =
          typeof e?.weekday === "number" && WEEKDAYS[e.weekday]
            ? WEEKDAYS[e.weekday]
            : "Sunday";
        const teacherInitials = e?.teacher?.initials
          ? String(e.teacher.initials).trim()
          : null;
        const teacherName = e?.teacher?.name ? String(e.teacher.name).trim() : null;
        const roomName = e?.room?.name ? String(e.room.name).trim() : null;

        return {
          id: `diuhub_${meta.code}_${e?.id || idx}_${batchParam}_${sectionParam}`,
          day,
          startTime: minsToHHMM(e?.startTime),
          endTime: minsToHHMM(e?.endTime),
          courseCode: e?.course?.code ? String(e.course.code).trim() : null,
          courseName: e?.course?.title ? String(e.course.title).trim() : null,
          teacher: teacherName,
          teacherInitials,
          facultyCode: teacherInitials,
          room: roomName,
          rawRoom: roomName,
          batch: batchParam,
          section: sectionParam,
          raw: {
            ...e,
            department: meta.code.toUpperCase(),
          },
        };
      }
    );

    sectionEntriesCache.set(cacheKey, { classes, timestamp: Date.now() });

    return NextResponse.json({
      success: true,
      dept: meta.code.toUpperCase(),
      version: meta.routineVersion,
      availableSections,
      classes,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to fetch DIUHub routine" },
      { status: 500 }
    );
  }
}
