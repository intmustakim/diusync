import { NextResponse } from "next/server";
import type { ClassEntry, ExamTerm } from "@/lib/types";

const BBA_EXAM_URL = "https://www.bba-archive.com/api/exam-routine";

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

function formatDateDMY(raw: string): string {
  const s = String(raw || "").trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  return s;
}

function splitExamRooms(roomsStr: string, totalStudents?: number) {
  const parts = String(roomsStr || "")
    .split(/[+,•]/)
    .map((r) => r.trim())
    .filter(Boolean);

  if (parts.length === 0) return [];

  if (!totalStudents || totalStudents <= 0) {
    return parts.map((room) => ({ room }));
  }

  const base = Math.floor(totalStudents / parts.length);
  const rem = totalStudents % parts.length;
  return parts.map((room, idx) => ({
    room,
    seats: base + (idx < rem ? 1 : 0),
  }));
}

export async function GET() {
  try {
    const res = await fetch(BBA_EXAM_URL, {
      headers: {
        "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
        Accept: "application/json",
      },
      next: { revalidate: 180 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: `BBA exam API returned ${res.status}` },
        { status: 502 }
      );
    }

    const json = await res.json();
    const rawExams: any[] = Array.isArray(json?.exams) ? json.exams : [];
    const meta = json?.meta || {};

    const examTypeRaw = String(meta?.examType || "").toLowerCase();
    const examTerm: ExamTerm = examTypeRaw.includes("mid") ? "mid" : "final";
    const semester = String(meta?.semester || "");

    const directoryMap = new Map<string, Set<string>>();
    const exams: (ClassEntry & { batch: string; section: string })[] = [];

    for (let i = 0; i < rawExams.length; i++) {
      const ex = rawExams[i];
      const batch = String(ex?.batch || "").trim();
      const section = String(ex?.section || "").trim().toUpperCase();
      if (!batch || !section) continue;

      if (!directoryMap.has(batch)) directoryMap.set(batch, new Set());
      directoryMap.get(batch)!.add(section);

      const { startTime, endTime } = parseTimeSlot(ex?.timeSlot || "");
      const dateStr = formatDateDMY(ex?.date || "");
      const instructor = ex?.instructor ? String(ex.instructor).trim() : null;
      const studentsNum = ex?.students && /^\d+$/.test(String(ex.students).trim())
        ? Number(String(ex.students).trim())
        : undefined;
      const parsedRooms = splitExamRooms(ex?.rooms || "", studentsNum);
      const roomSummary =
        parsedRooms.length > 0
          ? parsedRooms
              .map((r: any) => (r.seats ? `${r.room} (${r.seats})` : r.room))
              .join(", ")
          : String(ex?.rooms || "TBA").trim();

      exams.push({
        id: `bba_exam_${ex?.id ?? i}_${batch}_${section}`,
        day: String(ex?.day || "").trim(),
        date: dateStr || null,
        startTime,
        endTime,
        slot: ex?.slot ? String(ex.slot).trim() : null,
        courseCode: ex?.courseCode ? String(ex.courseCode).trim() : null,
        courseName: ex?.courseName ? String(ex.courseName).trim() : null,
        major: ex?._match?.major ? String(ex._match.major).trim() : null,
        teacher: null,
        teacherInitials: instructor,
        facultyCode: instructor,
        room: roomSummary,
        rawRoom: roomSummary,
        batch,
        section,
        raw: {
          ...ex,
          department: "BBA",
          batch,
          section,
          total: studentsNum,
          rooms: parsedRooms,
          semester,
          examTerm,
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

    return NextResponse.json({
      success: true,
      meta,
      examTerm,
      semester,
      batches: sortedBatches,
      directory,
      exams,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load BBA exam routine" },
      { status: 500 }
    );
  }
}
