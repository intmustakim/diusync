import { MetadataRoute } from "next";
import { DEFAULT_DEPARTMENTS } from "@/lib/departments";
import { getNotesFromDb } from "@/lib/notes";
import { fetchAllQuestionBankQuestions } from "@/lib/questionbank";
import { fetchBbaQuestions } from "@/lib/bba-questions";

export const dynamic = "force-dynamic";

const RTDB_BASE = "https://diusyncs-default-rtdb.firebaseio.com";

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
    ]);
  } catch {
    return fallback;
  }
}

async function fetchJson<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.diusync.com";
  const currentDate = new Date();

  const staticRoutes: {
    path: string;
    priority: number;
    changeFrequency: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  }[] = [
    { path: "", priority: 1.0, changeFrequency: "daily" },
    { path: "/routine", priority: 0.95, changeFrequency: "daily" },
    { path: "/coverpage", priority: 0.95, changeFrequency: "daily" },
    { path: "/exams", priority: 0.95, changeFrequency: "daily" },
    { path: "/exams/swe", priority: 0.9, changeFrequency: "daily" },
    { path: "/exams/cse", priority: 0.9, changeFrequency: "daily" },
    { path: "/exams/eee", priority: 0.85, changeFrequency: "daily" },
    { path: "/exams/bba", priority: 0.85, changeFrequency: "daily" },
    { path: "/my-routine", priority: 0.95, changeFrequency: "daily" },
    { path: "/routine/my-routine", priority: 0.95, changeFrequency: "daily" },
    { path: "/handnotes", priority: 0.95, changeFrequency: "daily" },
    { path: "/transport", priority: 0.9, changeFrequency: "daily" },
    { path: "/academic", priority: 0.9, changeFrequency: "daily" },
    { path: "/empty-rooms", priority: 0.9, changeFrequency: "daily" },
    { path: "/faculty", priority: 0.9, changeFrequency: "daily" },
    { path: "/cgpa", priority: 0.85, changeFrequency: "weekly" },
    { path: "/tuition-calculator", priority: 0.9, changeFrequency: "weekly" },
    { path: "/grade-predictor", priority: 0.9, changeFrequency: "weekly" },
    { path: "/campus-map", priority: 0.9, changeFrequency: "weekly" },
    { path: "/blood-donors", priority: 0.85, changeFrequency: "daily" },
    { path: "/batches", priority: 0.85, changeFrequency: "daily" },
    { path: "/routine-matcher", priority: 0.85, changeFrequency: "daily" },
    { path: "/attendance", priority: 0.85, changeFrequency: "weekly" },
    { path: "/notes", priority: 0.8, changeFrequency: "weekly" },
    { path: "/cr-info", priority: 0.8, changeFrequency: "weekly" },
    { path: "/registered-courses", priority: 0.8, changeFrequency: "weekly" },
    { path: "/custom-routine", priority: 0.8, changeFrequency: "weekly" },
    { path: "/promotion", priority: 0.8, changeFrequency: "weekly" },
    { path: "/menu", priority: 0.8, changeFrequency: "weekly" },
    { path: "/profile", priority: 0.75, changeFrequency: "weekly" },
    { path: "/about", priority: 0.8, changeFrequency: "monthly" },
    { path: "/contributor", priority: 0.75, changeFrequency: "monthly" },
    { path: "/contributors", priority: 0.75, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.75, changeFrequency: "monthly" },
    { path: "/feedback", priority: 0.7, changeFrequency: "monthly" },
    { path: "/bug", priority: 0.7, changeFrequency: "monthly" },
    { path: "/faculty/login", priority: 0.6, changeFrequency: "monthly" },
    { path: "/crs", priority: 0.7, changeFrequency: "monthly" },
    { path: "/terms", priority: 0.5, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.5, changeFrequency: "monthly" },
    { path: "/cookies", priority: 0.5, changeFrequency: "monthly" },
    { path: "/dmca", priority: 0.5, changeFrequency: "monthly" },
    { path: "/security", priority: 0.5, changeFrequency: "monthly" },
  ];

  for (const dept of DEFAULT_DEPARTMENTS) {
    staticRoutes.push({
      path: `/routine/${dept.id.toLowerCase()}`,
      priority: 0.9,
      changeFrequency: "daily",
    });
  }

  const entries: MetadataRoute.Sitemap = staticRoutes.map((item) => ({
    url: `${baseUrl}${item.path}`,
    lastModified: currentDate,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  const [notes, standardQuestions, bbaQuestions, teachersData, activeVersions] =
    await Promise.all([
      withTimeout(getNotesFromDb(), 6000, []),
      withTimeout(fetchAllQuestionBankQuestions(), 8000, []),
      withTimeout(fetchBbaQuestions(), 6000, []),
      withTimeout(
        fetchJson<Record<string, any> | null>(`${RTDB_BASE}/teachers.json`, null),
        5000,
        null
      ),
      withTimeout(
        fetchJson<Record<string, string> | null>(`${RTDB_BASE}/routines/active.json`, null),
        5000,
        null
      ),
    ]);

  const seenPaths = new Set(entries.map((e) => e.url));
  const addUrl = (
    url: string,
    priority: number,
    changeFrequency: "daily" | "weekly" | "monthly" = "weekly",
    lastModified: Date = currentDate
  ) => {
    if (seenPaths.has(url)) return;
    seenPaths.add(url);
    entries.push({ url, lastModified, changeFrequency, priority });
  };

  // 1. All Hand Notes
  for (const note of notes) {
    if (!note?.id || note.status === "rejected") continue;
    addUrl(
      `${baseUrl}/handnotes/note/${encodeURIComponent(note.id)}`,
      0.85,
      "weekly",
      note.createdAt ? new Date(note.createdAt) : currentDate
    );
  }

  // 2. All Question Bank Papers
  for (const q of standardQuestions) {
    if (!q?.id) continue;
    addUrl(`${baseUrl}/questionbank/${q.id}`, 0.85, "weekly");
  }

  // 3. All BBA Question Papers
  for (const bq of bbaQuestions) {
    if (!bq?.numericId) continue;
    addUrl(`${baseUrl}/questionbank/${bq.numericId}`, 0.85, "weekly");
  }

  // 4. All Faculty Profiles & Teacher Routine Pages
  if (teachersData && typeof teachersData === "object") {
    for (const t of Object.values(teachersData)) {
      const initial = String(t?.initial || "").trim().toLowerCase();
      const dept = String(t?.department || "swe").trim().toLowerCase();
      if (!initial || !/^[a-z0-9-]+$/i.test(initial)) continue;
      addUrl(
        `${baseUrl}/faculty/${encodeURIComponent(dept)}/${encodeURIComponent(initial)}`,
        0.75,
        "weekly"
      );
      addUrl(
        `${baseUrl}/teacher/${encodeURIComponent(dept)}/${encodeURIComponent(initial)}`,
        0.75,
        "weekly"
      );
    }
  }

  // 5. Active Department Batch & Section Routine Pages
  if (activeVersions && typeof activeVersions === "object") {
    const dirEntries = await Promise.all(
      Object.entries(activeVersions).map(async ([deptId, versionId]) => {
        if (!versionId) return null;
        const dir = await withTimeout(
          fetchJson<Record<string, string[]> | null>(
            `${RTDB_BASE}/routines/versions/${encodeURIComponent(versionId)}/directory.json`,
            null
          ),
          4000,
          null
        );
        return { deptId: deptId.toLowerCase(), dir };
      })
    );
    for (const item of dirEntries) {
      if (!item?.dir) continue;
      for (const [batch, sections] of Object.entries(item.dir)) {
        if (!Array.isArray(sections)) continue;
        for (const sec of sections) {
          addUrl(
            `${baseUrl}/routine/${encodeURIComponent(item.deptId)}/${encodeURIComponent(batch)}/${encodeURIComponent(sec.toLowerCase())}`,
            0.8,
            "daily"
          );
        }
      }
    }
  }

  return entries;
}
