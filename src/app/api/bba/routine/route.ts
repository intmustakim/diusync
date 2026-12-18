import { NextResponse } from "next/server";
import type { ClassEntry } from "@/lib/types";

const BBA_ROUTINE_URL = "https://www.bba-archive.com/api/routine?dept=bba";

function parseTime12To24(raw: string): string | null {
  const m = raw.trim().match(/^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const mins = m[2];
  const period = (m[3] || "").toLowerCase();
  if (period === "pm" && h !== 12) h += 12;
  if (period === "am" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${mins}`;
}

function parseTimeSlot(timeSlot: string): { startTime: string | null; endTime: string | null } {
  const parts = String(timeSlot || "")
    .split(/\s*[-–—]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length !== 2) return { startTime: null, endTime: null };
  return {
    startTime: parseTime12To24(parts[0]),
    endTime: parseTime12To24(parts[1]),
  };
}

export async function GET() {
  try {
    const res = await fetch(BBA_ROUTINE_URL, {
      headers: {
        "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
        Accept: "application/json",
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: `BBA routine API returned ${res.status}` },
        { status: 502 }
      );
    }

    const json = await res.json();
    const rawClasses: any[] = Array.isArray(json?.classes) ? json.classes : [];

    const directoryMap = new Map<string, Set<string>>();
    const classes: (ClassEntry & { batch: string; section: string })[] = [];

    for (let i = 0; i < rawClasses.length; i++) {
      const c = rawClasses[i];
      const batch = String(c?.batch || "").trim();
      const section = String(c?.section || "").trim().toUpperCase();
      if (!batch || !section) continue;

      if (!directoryMap.has(batch)) directoryMap.set(batch, new Set());
      directoryMap.get(batch)!.add(section);

      const { startTime, endTime } = parseTimeSlot(c?.timeSlot || "");
      const instructor = c?.instructor ? String(c.instructor).trim() : null;
      const room = c?.room ? String(c.room).trim() : null;

      classes.push({
        id: `bba_cls_${c?.id ?? i}_${batch}_${section}`,
        day: String(c?.day || "").trim(),
        startTime,
        endTime,
        courseCode: c?.courseCode ? String(c.courseCode).trim() : null,
        courseName: c?.courseName ? String(c.courseName).trim() : null,
        teacher: null,
        teacherInitials: instructor,
        facultyCode: instructor,
        room,
        rawRoom: room,
        batch,
        section,
        raw: {
          ...c,
          department: "BBA",
          type: c?.type || "Theory",
        },
      });
    }

    const directory: Record<string, string[]> = {};
    const sortedBatches = Array.from(directoryMap.keys()).sort(
      (a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0)
    );
    for (const b of sortedBatches) {
      directory[b] = Array.from(directoryMap.get(b)!).sort((a, b2) => a.localeCompare(b2));
    }

    return NextResponse.json(
      {
        success: true,
        meta: json?.meta || null,
        batches: sortedBatches,
        directory,
        classes,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load BBA class routine" },
      { status: 500 }
    );
  }
}
