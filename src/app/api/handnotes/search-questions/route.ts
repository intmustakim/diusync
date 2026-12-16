import { NextRequest, NextResponse } from "next/server";
import { fetchCourseSearchIndex, fetchCourseQuestions, fetchQuestionBankHome, compareQuestionsByRecency, Course, QuestionSummary } from "@/lib/questionbank";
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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawQ = (searchParams.get("q") || "").trim();
    const dept = (searchParams.get("dept") || searchParams.get("department") || "").trim().toUpperCase();

    if (!rawQ || rawQ.length < 2) {
      const [home, bbaAll] = await Promise.all([
        fetchQuestionBankHome(),
        !dept || dept === "ALL" || dept === "BBA" ? fetchBbaQuestions() : Promise.resolve([]),
      ]);
      const rawList = [...(home.newestQuestions || []), ...(home.popularQuestions || [])];
      const seen = new Set<number>();
      const questions: HandNoteQuestionItem[] = [];
      if (dept !== "BBA") {
        for (const q of rawList) {
          if (!q?.id || seen.has(q.id)) continue;
          seen.add(q.id);
          const qDept = (q.department?.shortName || "DIU").toUpperCase();
          if (dept && dept !== "ALL" && qDept !== dept) continue;
          const cTitle = q.course?.name || "DIU Question Paper";
          questions.push({
            id: q.id,
            kind: "question",
            title: cTitle,
            courseCode: cTitle.length <= 10 ? cTitle.toUpperCase() : "QUESTION",
            courseTitle: cTitle,
            department: q.department?.shortName || "DIU",
            semester: q.semester?.name || "Exam",
            examType: q.examType?.name || "Midterm / Final",
            views: q.viewCount || 0,
            fileType: "pdf",
            createdAt: Date.now() - (q.id % 1000) * 86400000,
            url: `/questionbank/${q.id}`,
            submissionCount: q.submissionCounts?.published || 1,
          });
        }
      }
      if (bbaAll.length > 0) {
        const bbaItems = bbaAll.map(toBbaHandNoteItem).sort(compareQuestionsByRecency);
        const limit = dept === "BBA" ? 150 : 25;
        for (const item of bbaItems.slice(0, limit)) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            questions.push(item);
          }
        }
      }
      questions.sort(compareQuestionsByRecency);
      return NextResponse.json({ success: true, questions });
    }

    const normCode = normalizeCourseCode(rawQ);
    const catalog = courseCatalog as Record<string, string>;
    const resolvedTitle = catalog[normCode] || resolveCourseTitle(rawQ);

    const courses = await fetchCourseSearchIndex();
    if (!courses || courses.length === 0) {
      return NextResponse.json({ success: true, questions: [] });
    }

    const qLower = rawQ.toLowerCase();
    const qClean = qLower.replace(/[\s\-_.]+/g, "");
    const resolvedLower = resolvedTitle.toLowerCase();

    // Scoring function to match relevant courses
    const scoreCourse = (c: Course): number => {
      let score = 0;
      const cName = c.name.toLowerCase();
      const cClean = cName.replace(/[\s\-_.]+/g, "");
      const cDept = (c.departmentShortName || "").trim().toUpperCase();
      const aliases = (c.aliases || []).map((a) => a.toLowerCase());

      const isSameDept = dept && dept !== "ALL" && cDept === dept;
      if (isSameDept) {
        score += 40;
      }

      // Exact or direct code match in aliases (e.g. "swe111", "algo", "ada", "sp", "ds")
      if (aliases.includes(qLower) || aliases.includes(qClean)) {
        score += 70;
      }

      // Partial alias match
      if (aliases.some((a) => a.includes(qLower) || qLower.includes(a))) {
        score += 45;
      }

      // Resolved catalog title match
      if (resolvedLower && (cName.includes(resolvedLower) || resolvedLower.includes(cName))) {
        score += 80;
      }

      // Direct name match
      if (cName.includes(qLower) || cClean.includes(qClean)) {
        score += 60;
      }

      // Word matches
      const words = qLower.split(/\s+/).filter((w) => w.length > 2);
      for (const w of words) {
        if (cName.includes(w)) score += 25;
      }

      // Published questions bonus
      if (c.publishedCount > 0) {
        score += Math.min(c.publishedCount, 20);
      } else {
        score -= 30; // Deprioritize courses with 0 questions
      }

      return score;
    };

    const rankedCourses = courses
      .map((c) => ({ course: c, score: scoreCourse(c) }))
      .filter((item) => item.score >= 30)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3); // Take top 3 matching courses

    if (rankedCourses.length === 0) {
      return NextResponse.json({ success: true, questions: [] });
    }

    // Fetch questions for matched courses
    const questionResults = await Promise.all(
      rankedCourses.map(async ({ course }) => {
        try {
          const res = await fetchCourseQuestions(course.id, 1, 15);
          return { course, items: res.items || [] };
        } catch {
          return { course, items: [] as QuestionSummary[] };
        }
      })
    );

    const questions: HandNoteQuestionItem[] = [];
    const seenIds = new Set<number>();

    for (const { course, items } of questionResults) {
      for (const q of items) {
        if (seenIds.has(q.id)) continue;
        seenIds.add(q.id);

        const courseCode =
          (course.aliases && course.aliases[0] ? course.aliases[0].toUpperCase() : null) ||
          normCode ||
          (course.name.length <= 10 ? course.name.toUpperCase() : "QUESTION");

        questions.push({
          id: q.id,
          kind: "question",
          title: q.course?.name || course.name,
          courseCode: courseCode,
          courseTitle: q.course?.name || course.name,
          department: q.department?.shortName || course.departmentShortName || dept || "DIU",
          semester: q.semester?.name || "Exam",
          examType: q.examType?.name || "Midterm / Final",
          views: q.viewCount || 0,
          fileType: "pdf",
          createdAt: Date.now() - (q.id % 1000) * 86400000,
          url: `/questionbank/${q.id}`,
          submissionCount: q.submissionCounts?.published || 1,
        });
      }
    }

    // Also include matching BBA questions when dept is ALL or BBA
    if (!dept || dept === "ALL" || dept === "BBA") {
      const bbaAll = await fetchBbaQuestions();
      for (const bq of bbaAll) {
        if (seenIds.has(bq.numericId)) continue;
        const hay = `${bq.courseCode} ${bq.courseTitle} ${bq.title} ${bq.semester} ${bq.examType}`.toLowerCase();
        const hayClean = hay.replace(/[\s\-_.]+/g, "");
        if (hay.includes(qLower) || hayClean.includes(qClean)) {
          seenIds.add(bq.numericId);
          questions.push(toBbaHandNoteItem(bq));
        }
      }
    }

    // Sort questions by latest semester first (e.g. Fall 26), and Quiz > Midterm > Final
    questions.sort(compareQuestionsByRecency);

    return NextResponse.json({
      success: true,
      query: rawQ,
      matchedCourses: rankedCourses.map((r) => r.course.name),
      questions,
    });
  } catch (err: any) {
    console.error("Error in search-questions API:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to search questions", questions: [] },
      { status: 500 }
    );
  }
}
