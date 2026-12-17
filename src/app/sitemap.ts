import { MetadataRoute } from "next";
import { DEFAULT_DEPARTMENTS } from "@/lib/departments";
import { getNotesFromDb } from "@/lib/notes";
import { fetchAllQuestionBankQuestions } from "@/lib/questionbank";
import { fetchBbaQuestions } from "@/lib/bba-questions";

export const revalidate = 3600;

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

  // Include every department's routine hub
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

  // Fetch dynamic handnotes, question bank papers, and BBA papers in parallel (bounded by timeout)
  const [notes, standardQuestions, bbaQuestions] = await Promise.all([
    withTimeout(getNotesFromDb(), 6000, []),
    withTimeout(fetchAllQuestionBankQuestions(), 8000, []),
    withTimeout(fetchBbaQuestions(), 6000, []),
  ]);

  const seenPaths = new Set(entries.map((e) => e.url));

  for (const note of notes) {
    if (!note?.id || note.status === "rejected") continue;
    const url = `${baseUrl}/handnotes/note/${encodeURIComponent(note.id)}`;
    if (seenPaths.has(url)) continue;
    seenPaths.add(url);
    entries.push({
      url,
      lastModified: note.createdAt ? new Date(note.createdAt) : currentDate,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  for (const q of standardQuestions) {
    if (!q?.id) continue;
    const url = `${baseUrl}/questionbank/${q.id}`;
    if (seenPaths.has(url)) continue;
    seenPaths.add(url);
    entries.push({
      url,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  for (const bq of bbaQuestions) {
    if (!bq?.numericId) continue;
    const url = `${baseUrl}/questionbank/${bq.numericId}`;
    if (seenPaths.has(url)) continue;
    seenPaths.add(url);
    entries.push({
      url,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  return entries;
}
