// @ts-nocheck
import type { ClassEntry } from "@/lib/types";

// Firebase Realtime Database REST API is perfect for Vercel Serverless
// It avoids WebSocket hanging issues from the Client SDK.
const DB_URL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com";

async function fetchFirebase<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${DB_URL}/${path}.json`, { 
      next: { revalidate: 0 }, // no cache for live bot
      headers: { "Content-Type": "application/json" }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error("Firebase fetch error:", error);
    return null;
  }
}

// Fetch departments
export async function getActiveDepartments(): Promise<Department[]> {
  const data = await fetchFirebase<Record<string, any>>("departments");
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
  const versionId = await fetchFirebase<string>(`global/liveVersionIds/${deptId}`);
  return versionId || null;
}

// Get all classes for an active version
export async function getClassesForVersion(versionId: string): Promise<ClassEntry[]> {
  const data = await fetchFirebase<Record<string, ClassEntry>>(`live/versions/${versionId}/classes`);
  if (!data) return [];
  return Object.values(data);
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
