import type { QuestionDetail, QuestionSummary } from "@/lib/questionbank";
import { registerCleanPdfBundle, registerCleanPdfFile } from "@/lib/questionbank";
import { compareQuestionsByRecency } from "@/lib/questionbank-sorting";
import type { HandNoteQuestionItem } from "@/app/api/handnotes/search-questions/route";

const BBA_QUESTIONS_PAGE_URL = "https://www.bba-archive.com/questions";
const CACHE_TTL_MS = 15 * 60 * 1000;

export interface RawBbaQuestion {
  id: string;
  title?: string;
  courseTitle?: string;
  courseCode?: string;
  semester?: string;
  batch?: string;
  fileUrl?: string | null;
  fileUrls?: string[] | null;
  fileType?: string;
  examType?: string;
  uploadedBy?: string;
  uploadedAt?: number;
  status?: string;
}

export interface BbaQuestionRecord {
  numericId: number;
  courseNumericId: number;
  uuid: string;
  title: string;
  courseTitle: string;
  courseCode: string;
  semester: string;
  examType: string;
  batch: string;
  fileUrl: string;
  fileUrls: string[];
  fileType: string;
  uploadedBy: string;
  uploadedAt: number;
}

let cachedList: BbaQuestionRecord[] | null = null;
let cacheTimestamp = 0;
let inFlightPromise: Promise<BbaQuestionRecord[]> | null = null;

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function isBbaNumericId(id: string | number): boolean {
  const n = typeof id === "number" ? id : Number(id);
  return Number.isFinite(n) && n >= 900_000_000 && n < 999_000_000;
}

function toBbaNumericId(uuid: string): number {
  return 900_000_000 + (stableHash(uuid) % 98_999_999);
}

function toBbaCourseId(courseKey: string): number {
  return 900_000 + (stableHash(courseKey.toLowerCase()) % 99_999);
}

export async function fetchBbaQuestions(): Promise<BbaQuestionRecord[]> {
  if (cachedList && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedList;
  }
  if (inFlightPromise) return inFlightPromise;

  inFlightPromise = (async () => {
    try {
      const res = await fetch(BBA_QUESTIONS_PAGE_URL, {
        headers: {
          "User-Agent": "DIUSync/1.0 (+https://www.diusync.com)",
          Accept: "text/html",
        },
        cache: "no-store",
      });
      if (!res.ok) return cachedList || [];

      const html = await res.text();
      const match = html.match(/allQuestions\s*=\s*(\[\{[\s\S]*?\}\]);/);
      if (!match) return cachedList || [];

      const raw: RawBbaQuestion[] = JSON.parse(match[1]);
      const seenIds = new Set<number>();
      const out: BbaQuestionRecord[] = [];

      for (const q of raw) {
        if (!q?.id) continue;
        if (q.status && q.status.toLowerCase() !== "approved") continue;

        const fileUrls = Array.isArray(q.fileUrls)
          ? q.fileUrls.filter((u) => typeof u === "string" && u.startsWith("https://"))
          : [];
        const primaryUrl =
          (typeof q.fileUrl === "string" && q.fileUrl.startsWith("https://")
            ? q.fileUrl
            : fileUrls[0]) || "";
        if (!primaryUrl) continue;

        let numericId = toBbaNumericId(q.id);
        while (seenIds.has(numericId)) {
          numericId += 1;
        }
        seenIds.add(numericId);

        const rawCourseTitle = (q.courseTitle || "").trim();
        const isMissingTitle = !rawCourseTitle || ["-", "n/a", "null", "none"].includes(rawCourseTitle.toLowerCase());
        const courseTitle = isMissingTitle
          ? (q.title || "BBA Question Paper").trim()
          : rawCourseTitle;
        const rawCode = (q.courseCode || "").trim().toUpperCase();
        const courseCode =
          !rawCode || rawCode === "-"
            ? "BBA"
            : /^\d{1,3}$/.test(rawCode) && q.batch
            ? q.batch.toUpperCase()
            : rawCode;
        const semester = (q.semester || "Exam").trim();
        const examType = (q.examType || "Midterm / Final").trim();
        const title = (q.title || `${courseCode} – ${courseTitle}`).trim();

        out.push({
          numericId,
          courseNumericId: toBbaCourseId(`${courseCode}:${courseTitle}`),
          uuid: q.id,
          title,
          courseTitle,
          courseCode,
          semester,
          examType,
          batch: (q.batch || "").trim(),
          fileUrl: primaryUrl,
          fileUrls: fileUrls.length > 0 ? fileUrls : [primaryUrl],
          fileType: (q.fileType || "pdf").toLowerCase(),
          uploadedBy: q.uploadedBy || "BBA Archive",
          uploadedAt: Number(q.uploadedAt || Date.now()),
        });
      }

      cachedList = out;
      cacheTimestamp = Date.now();
      return out;
    } catch {
      return cachedList || [];
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

export function toBbaHandNoteItem(q: BbaQuestionRecord): HandNoteQuestionItem {
  return {
    id: q.numericId,
    kind: "question",
    title: q.courseTitle,
    courseCode: q.courseCode,
    courseTitle: q.courseTitle,
    department: "BBA",
    semester: q.semester,
    examType: q.examType,
    views: 0,
    fileType: q.fileType,
    createdAt: q.uploadedAt,
    url: `/questionbank/${q.numericId}`,
    submissionCount: q.fileUrls.length || 1,
  };
}

function toBbaSummary(q: BbaQuestionRecord): QuestionSummary {
  return {
    id: q.numericId,
    department: { id: 90, name: "Business Administration", shortName: "BBA" },
    course: { id: q.courseNumericId, name: `${q.courseCode} — ${q.courseTitle}` },
    semester: { id: 1, name: q.semester },
    examType: { id: 1, name: q.examType },
    viewCount: 0,
    submissionCounts: { published: q.fileUrls.length || 1 },
  };
}

export async function getBbaQuestionDetail(numericId: number): Promise<{
  question: QuestionDetail;
  relatedExams: QuestionSummary[];
} | null> {
  const all = await fetchBbaQuestions();
  const target = all.find((q) => q.numericId === numericId);
  if (!target) return null;

  const summary = toBbaSummary(target);
  const cleanCode =
    target.fileUrls.length > 1
      ? registerCleanPdfBundle(target.uuid, target.fileUrls, "bba")
      : registerCleanPdfFile(target.fileUrl, "bba");
  const submissions = [
    {
      id: target.numericId * 10,
      status: "published",
      fileSize: 0,
      createdAt: new Date(target.uploadedAt).toISOString(),
      batch: target.batch || null,
      uploader: {
        id: "bba-archive",
        name: target.uploadedBy || "BBA Archive",
      },
      fileUrl: target.fileUrl,
      cleanFileUrl: `/questionbank/file/bba/${cleanCode}.pdf`,
      copyCode: target.uuid.slice(0, 6),
    },
  ];

  const relatedExams = all
    .filter(
      (q) =>
        q.numericId !== target.numericId &&
        (q.courseNumericId === target.courseNumericId ||
          q.courseCode.toLowerCase() === target.courseCode.toLowerCase())
    )
    .map(toBbaSummary)
    .sort(compareQuestionsByRecency)
    .slice(0, 25);

  return {
    question: {
      ...summary,
      submissions,
    },
    relatedExams,
  };
}
