import { get, ref } from "firebase/database";
import { db } from "@/lib/firebase";
import type { ClassEntry, Department } from "@/lib/types";

// Fetch departments
export async function getActiveDepartments(): Promise<Department[]> {
  const snapshot = await get(ref(db, "departments"));
  const data = snapshot.val();
  if (!data) return [];
  const depts = Object.keys(data).map((key) => ({
    id: key,
    ...data[key],
  })) as Department[];
  
  // Sort SWE first
  return depts.sort((a, b) => {
    if (a.id.toLowerCase() === "swe") return -1;
    if (b.id.toLowerCase() === "swe") return 1;
    return a.name.localeCompare(b.name);
  });
}

// Get the active version ID for a department
export async function getLiveVersionId(deptId: string): Promise<string | null> {
  const snapshot = await get(ref(db, `global/liveVersionIds/${deptId}`));
  return snapshot.val() || null;
}

// Get all classes for an active version
export async function getClassesForVersion(versionId: string): Promise<ClassEntry[]> {
  const snapshot = await get(ref(db, `live/versions/${versionId}/classes`));
  const data = snapshot.val();
  if (!data) return [];
  return Object.values(data) as ClassEntry[];
}

// Derive batches from classes
export function getBatchesFromClasses(classes: ClassEntry[]): string[] {
  const batches = new Set<string>();
  classes.forEach(c => {
    if (c.batch) batches.add(String(c.batch));
  });
  return Array.from(batches).sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    return isNaN(na) || isNaN(nb) ? a.localeCompare(b) : nb - na;
  });
}

// Derive sections from classes for a specific batch
export function getSectionsForBatch(classes: ClassEntry[], batch: string): string[] {
  const sections = new Set<string>();
  classes.forEach(c => {
    if (String(c.batch) === batch && c.section) {
      sections.add(String(c.section));
    }
  });
  return Array.from(sections).sort((a, b) => a.localeCompare(b));
}

// Get routine for a batch and section
export function getRoutineForSection(classes: ClassEntry[], batch: string, section: string): ClassEntry[] {
  return classes.filter(c => String(c.batch) === batch && String(c.section) === section);
}
