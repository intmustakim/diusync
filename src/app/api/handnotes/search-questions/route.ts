import { NextRequest, NextResponse } from "next/server";
import {
  fetchAllQuestionBankQuestions,
  fetchCourseSearchIndex,
  compareQuestionsByRecency,
  Course,
  QuestionSummary,
} from "@/lib/questionbank";
import { fetchBbaQuestions, toBbaHandNoteItem } from "@/lib/bba-questions";
import { normalizeCourseCode, resolveCourseTitle } from "@/lib/course-catalog";
import courseCatalog from "@/lib/course-catalog.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface HandNoteQuestionItem {
  id: number;
  kind: "question";
  title: string;
  courseCode: string;
  courseTitle: string;
  department: string;
  semester: string;
  examType: string;
  views: number;
  fileType: string;
  createdAt: number;
  url: string;
  submissionCount: number;
}

function toStandardHandNoteItem(
  q: QuestionSummary,
  courseAliasesById?: Map<number, string[]>
): HandNoteQuestionItem {
  const cTitle = q.course?.name || "DIU Question Paper";
  const aliases = q.course?.id ? courseAliasesById?.get(q.course.id) : undefined;
  const courseCode =
    (aliases && aliases[0] ? aliases[0].toUpperCase() : null) ||
    (cTitle.length <= 10 ? cTitle.toUpperCase() : "QUESTION");

  return {
    id: q.id,
    kind: "question",
    title: cTitle,
    courseCode,
    courseTitle: cTitle,
    department: q.department?.shortName || "DIU",
    semester: q.semester?.name || "Exam",
    examType: q.examType?.name || "Midterm / Final",
    views: q.viewCount || 0,
    fileType: "pdf",
    createdAt: Date.now() - (q.id % 1000) * 86400000,
    url: `/questionbank/${q.id}`,
    submissionCount: q.submissionCounts?.published || 1,
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQ = (searchParams.get("q") || "").trim();
    const dept = (searchParams.get("dept") || searchParams.get("department") || "")
      .trim()
      .toUpperCase();

    const includeStandard = !dept || dept === "ALL" || dept !== "BBA";
    const includeBba = !dept || dept === "ALL" || dept === "BBA";

    const [allStandard, bbaAll, courses] = await Promise.all([
      includeStandard ? fetchAllQuestionBankQuestions() : Promise.resolve([]),
      includeBba ? fetchBbaQuestions() : Promise.resolve([]),
      fetchCourseSearchIndex().catch(() => [] as Course[]),
    ]);

    const courseAliasesById = new Map<number, string[]>();
    const matchedCourseIds = new Set<number>();
    const matchedCourseNames: string[] = [];

    for (const c of courses) {
      if (c?.id && Array.isArray(c.aliases)) {
        courseAliasesById.set(c.id, c.aliases);
      }
    }

    if (!rawQ || rawQ.length < 2) {
      const seen = new Set<number>();
      const questions: HandNoteQuestionItem[] = [];

      if (includeStandard) {
        for (const q of allStandard) {
          if (!q?.id || seen.has(q.id)) continue;
          const qDept = (q.department?.shortName || "DIU").toUpperCase();
          if (dept && dept !== "ALL" && qDept !== dept) continue;
          seen.add(q.id);
          questions.push(toStandardHandNoteItem(q, courseAliasesById));
        }
      }

      if (includeBba && bbaAll.length > 0) {
        for (const bq of bbaAll) {
          if (seen.has(bq.numericId)) continue;
          seen.add(bq.numericId);
          questions.push(toBbaHandNoteItem(bq));
        }
      }

      questions.sort(compareQuestionsByRecency);
      return NextResponse.json(
        {
          success: true,
          total: questions.length,
          questions,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
          },
        }
      );
    }

    const normCode = normalizeCourseCode(rawQ);
    const catalog = courseCatalog as Record<string, string>;
    const resolvedTitle = catalog[normCode] || resolveCourseTitle(rawQ);
    const qLower = rawQ.toLowerCase();
    const qClean = qLower.replace(/[\s\-_.]+/g, "");
    const resolvedLower = resolvedTitle.toLowerCase();
    const words = qLower.split(/\s+/).filter((w) => w.length > 2);

    for (const c of courses) {
      const cName = c.name.toLowerCase();
      const cClean = cName.replace(/[\s\-_.]+/g, "");
      const aliases = (c.aliases || []).map((a) => a.toLowerCase());

      const isMatch =
        aliases.includes(qLower) ||
        aliases.includes(qClean) ||
        aliases.some((a) => a.includes(qLower) || qLower.includes(a)) ||
        (resolvedLower && (cName.includes(resolvedLower) || resolvedLower.includes(cName))) ||
        cName.includes(qLower) ||
        cClean.includes(qClean) ||
        (words.length > 0 && words.every((w) => cName.includes(w)));

      if (isMatch) {
        matchedCourseIds.add(c.id);
        matchedCourseNames.push(c.name);
      }
    }

    const seenIds = new Set<number>();
    const questions: HandNoteQuestionItem[] = [];

    if (includeStandard) {
      for (const q of allStandard) {
        if (!q?.id || seenIds.has(q.id)) continue;
        const qDept = (q.department?.shortName || "DIU").toUpperCase();
        if (dept && dept !== "ALL" && qDept !== dept) continue;

        const cId = q.course?.id;
        const hay = `${q.course?.name || ""} ${qDept} ${q.semester?.name || ""} ${q.examType?.name || ""}`.toLowerCase();
        const hayClean = hay.replace(/[\s\-_.]+/g, "");
        const directMatch =
          (cId && matchedCourseIds.has(cId)) ||
          hay.includes(qLower) ||
          hayClean.includes(qClean) ||
          (resolvedLower && hay.includes(resolvedLower));

        if (directMatch) {
          seenIds.add(q.id);
          questions.push(toStandardHandNoteItem(q, courseAliasesById));
        }
      }
    }

    if (includeBba && bbaAll.length > 0) {
      for (const bq of bbaAll) {
        if (seenIds.has(bq.numericId)) continue;
        const hay = `${bq.courseCode} ${bq.courseTitle} ${bq.title} ${bq.semester} ${bq.examType}`.toLowerCase();
        const hayClean = hay.replace(/[\s\-_.]+/g, "");
        if (
          hay.includes(qLower) ||
          hayClean.includes(qClean) ||
          (resolvedLower && hay.includes(resolvedLower))
        ) {
          seenIds.add(bq.numericId);
          questions.push(toBbaHandNoteItem(bq));
        }
      }
    }

    questions.sort(compareQuestionsByRecency);

    return NextResponse.json(
      {
        success: true,
        query: rawQ,
        total: questions.length,
        matchedCourses: matchedCourseNames,
        questions,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
        },
      }
    );
  } catch (err: any) {
    console.error("Error in search-questions API:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to search questions", questions: [] },
      { status: 500 }
    );
  }
}
