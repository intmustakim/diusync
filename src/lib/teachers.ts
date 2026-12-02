import type { ClassEntry } from "./types";
import courseCatalog from "./course-catalog.json";

export interface TeacherSummary {
  /** Short initials used on the routine, e.g. "SD". */
  initials: string;
  /** Full name when the routine carries one, otherwise the initials. */
  name: string;
  key: string;
  classCount: number;
  sections: string[];
  department?: string;
}

/** URL-safe key for a teacher. */
export function teacherKey(initials: string | null | undefined, department?: string | null): string {
  if (!initials) return "";
  const base = initials.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (!department) return base;
  return `${department.trim().toLowerCase().replace(/[^a-z0-9]+/g, "")}-${base}`;
}

function initialsFromName(name: string): string {
  const cleaned = name.replace(/\([^)]*\)/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  return words
    .filter((word) => !/^(mr|mrs|ms|md|dr|prof|professor|engr)\.?$/i.test(word))
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 4);
}

/** The initials a routine uses for this class entry. */
export function entryInitials(entry: ClassEntry): string {
  const explicit = (entry.teacherInitials ?? "").trim();
  if (explicit) return explicit.toUpperCase();
  const teacher = (entry.teacher ?? "").trim();
  if (!teacher) return "";
  // Routines usually print short initials directly, e.g. "SD" or "MSR".
  if (/^[A-Za-z.\s-]{1,6}$/.test(teacher) && !teacher.includes(" ")) {
    return teacher.replace(/[.\s-]/g, "").toUpperCase();
  }
  const bracket = teacher.match(/\(([A-Za-z.]{1,6})\)\s*$/);
  if (bracket?.[1]) return bracket[1].replace(/\./g, "").toUpperCase();
  return initialsFromName(teacher);
}

function entryName(entry: ClassEntry): string {
  const teacher = (entry.teacher ?? "").trim();
  return teacher || entryInitials(entry);
}

/** Every teacher that appears in a published routine. */
export function collectTeachers(classes: ClassEntry[]): TeacherSummary[] {
  const map = new Map<string, TeacherSummary>();
  for (const entry of classes) {
    const initials = entryInitials(entry);
    if (!initials) continue;
    
    // Group by initials ONLY to match existing behavior when department is unknown,
    // but ideally we'd separate them. For now, since `classesForTeacher` relies on this,
    // let's keep the key as initials, but we should probably include department.
    // Wait, the user wants them separated by department.
    const key = teacherKey(initials, entry.department);
    if (!key) continue;
    const current = map.get(key);
    const label = `${entry.batch}-${entry.section}`;
    if (current) {
      current.classCount += 1;
      if (!current.sections.includes(label)) current.sections.push(label);
      if (current.name.length <= initials.length) {
        const name = entryName(entry);
        if (name.length > current.name.length) current.name = name;
      }
    } else {
      map.set(key, {
        initials,
        name: entryName(entry),
        key,
        classCount: 1,
        sections: [label],
        department: entry.department ?? undefined,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.initials.localeCompare(b.initials));
}

export function classesForTeacher(classes: ClassEntry[], initials: string, department?: string | null): ClassEntry[] {
  const wantedInitial = teacherKey(initials);
  return classes.filter((entry) => {
    const entryInitial = teacherKey(entryInitials(entry));
    if (entryInitial !== wantedInitial) return false;
    
    if (department) {
      const wantedDept = department.toLowerCase().replace(/[^a-z0-9]+/g, "");
      const entryDept = (entry.department || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
      if (entryDept && entryDept !== wantedDept) return false;
    }
    return true;
  });
}

/** Teachers matching what the student typed in the search box. */
export function matchTeachers(
  teachers: TeacherSummary[],
  query: string,
  limit = 6,
): TeacherSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored = teachers
    .map((teacher) => {
      const initials = teacher.initials.toLowerCase();
      const name = teacher.name.toLowerCase();
      let score = -1;
      if (initials === q) score = 0;
      else if (initials.startsWith(q)) score = 1;
      else if (name.startsWith(q)) score = 2;
      else if (name.includes(q)) score = 3;
      else if (initials.includes(q)) score = 4;
      return { teacher, score };
    })
    .filter((item) => item.score >= 0)
    .sort((a, b) => a.score - b.score || a.teacher.initials.localeCompare(b.teacher.initials));
  return scored.slice(0, limit).map((item) => item.teacher);
}

function buildCompactCourseMap(source: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(source)) {
    if (!v) continue;
    out[k.replace(/\s+/g, "").toUpperCase()] = v;
  }
  return out;
}

const COMPACT_CATALOG = buildCompactCourseMap(courseCatalog as Record<string, string>);

/** Hydrates missing courseName on teacher routine entries from RTDB mappings and the static catalog. */
export function enrichTeacherClasses<T extends { courseCode?: string | null; courseName?: string | null }>(
  classes: T[],
  deptMappings: Record<string, string> = {},
  allMappings: Record<string, string> = {},
): T[] {
  const compactDept = buildCompactCourseMap(deptMappings);
  const compactAll = buildCompactCourseMap(allMappings);

  return classes.map((entry) => {
    const rawCode = (entry.courseCode || "").trim();
    const compactCode = rawCode.replace(/\s+/g, "").toUpperCase();
    const baseCode = rawCode.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, "").toUpperCase();

    const mapped =
      deptMappings[rawCode] ||
      compactDept[compactCode] ||
      compactDept[baseCode] ||
      allMappings[rawCode] ||
      compactAll[compactCode] ||
      compactAll[baseCode] ||
      (courseCatalog as Record<string, string>)[rawCode] ||
      COMPACT_CATALOG[compactCode] ||
      COMPACT_CATALOG[baseCode];

    const resolvedName = mapped || entry.courseName || (entry as any).courseTitle || null;
    if (resolvedName === entry.courseName) return entry;
    return { ...entry, courseName: resolvedName };
  });
}
