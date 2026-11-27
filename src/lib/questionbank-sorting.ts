/**
 * DIU Question Bank Sorting & Chronological Ranking Engine
 * Pure isomorphic module safe for both server and client components.
 */

/**
 * Computes a numeric weight for a semester name so newer semesters have higher weight.
 * DIU Semesters follow: Spring (1) < Summer (2) < Fall (3) within each year.
 * e.g.,
 * "Fall 26" / "Fall 2026"     -> 20263
 * "Summer 26" / "Summer 2026" -> 20262
 * "Spring 26" / "Spring 2026" -> 20261
 * "Fall 25" / "Fall 2025"     -> 20253
 */
export function getSemesterWeight(semesterName?: string | null): number {
  if (!semesterName) return 0;
  const str = semesterName.trim().toLowerCase();
  const yearMatch = str.match(/\b(20\d{2}|\d{2})\b/);
  let year = 0;
  if (yearMatch) {
    const rawY = parseInt(yearMatch[1], 10);
    year = rawY < 100 ? 2000 + rawY : rawY;
  }
  let season = 0;
  if (str.includes("fall") || str.includes("autumn")) season = 3;
  else if (str.includes("summer")) season = 2;
  else if (str.includes("spring")) season = 1;

  return year * 10 + season;
}

/**
 * Returns rank for exam types so Quiz comes first, then Midterm, then Final:
 * Quiz / CT / Class Test -> 1
 * Midterm -> 2
 * Final -> 3
 * Other -> 4
 */
export function getExamTypeRank(examTypeName?: string | null): number {
  if (!examTypeName) return 99;
  const str = examTypeName.trim().toLowerCase();
  if (str.includes("quiz") || str.includes("ct") || str.includes("test")) return 1;
  if (str.includes("lab") && str.includes("mid")) return 2.2;
  if (str.includes("mid")) return 2.1;
  if (str.includes("lab") && str.includes("final")) return 3.2;
  if (str.includes("final")) return 3.1;
  return 4;
}

/**
 * Comparator to sort questions:
 * 1. Latest semester first (e.g. Fall 26 before Summer 26 before Spring 26 before Fall 25)
 * 2. Within a semester: Quiz > Midterm > Final
 * 3. Tie-breaker: View count descending
 * 4. Fallback: ID descending
 */
export function compareQuestionsByRecency(a: any, b: any): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;

  const semA = typeof a.semester === "string" ? a.semester : a.semester?.name;
  const semB = typeof b.semester === "string" ? b.semester : b.semester?.name;
  const weightA = getSemesterWeight(semA);
  const weightB = getSemesterWeight(semB);

  // 1. Primary: Latest semester first (descending)
  if (weightA !== weightB) {
    return weightB - weightA;
  }

  // 2. Secondary: Quiz (1) > Midterm (2) > Final (3) (ascending rank)
  const typeA = typeof a.examType === "string" ? a.examType : a.examType?.name;
  const typeB = typeof b.examType === "string" ? b.examType : b.examType?.name;
  const rankA = getExamTypeRank(typeA);
  const rankB = getExamTypeRank(typeB);
  if (rankA !== rankB) {
    return rankA - rankB;
  }

  // 3. Tertiary: Views / popularity descending
  const viewsA = a.views ?? a.viewCount ?? 0;
  const viewsB = b.views ?? b.viewCount ?? 0;
  if (viewsA !== viewsB) {
    return viewsB - viewsA;
  }

  // 4. Fallback: ID descending
  return (b.id || 0) - (a.id || 0);
}
