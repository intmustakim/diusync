import courseCatalog from "./course-catalog.json";

/**
 * Normalizes course codes for robust dictionary matching.
 * Examples: "SE 111", "SE-111", "se_111", "se111" -> "SE111"
 */
export function normalizeCourseCode(code?: string | null): string {
  if (!code) return "";
  return code.trim().replace(/[\s\-_]+/g, "").toUpperCase();
}

/**
 * Resolves the official DIU course title using a multi-tier lookup:
 * 1. Live department-specific course mappings from Firebase RTDB.
 * 2. Unified DIUSync Course Catalog (Question Bank + 680+ Scanned Papers + All RTDB Departments).
 * 3. Fallback name if valid and not "Unknown".
 * 4. Clean Course Code (NEVER returns "Unknown Course").
 */
export function resolveCourseTitle(
  code?: string | null,
  liveMappings?: Record<string, string> | null,
  fallbackName?: string | null
): string {
  if (!code && !fallbackName) return "";
  const rawCode = (code || "").trim();
  const norm = normalizeCourseCode(rawCode);

  // 1. Live department course mappings
  if (liveMappings && typeof liveMappings === "object") {
    if (liveMappings[rawCode]) return liveMappings[rawCode];
    if (liveMappings[rawCode.toUpperCase()]) return liveMappings[rawCode.toUpperCase()];
    if (liveMappings[norm]) return liveMappings[norm];
  }

  // 2. Question Bank & Scanned Papers Catalog (1,120+ courses)
  const catalog = courseCatalog as Record<string, string>;
  if (catalog[norm]) return catalog[norm];
  if (catalog[rawCode.toUpperCase()]) return catalog[rawCode.toUpperCase()];

  // Try matching without trailing LAB or suffix
  const baseCode = norm.replace(/LAB$/i, "");
  if (baseCode && catalog[baseCode]) {
    const isLab = norm.endsWith("LAB") || (fallbackName || "").toLowerCase().includes("lab");
    return isLab ? `${catalog[baseCode]} Lab` : catalog[baseCode];
  }

  // 3. Fallback name if valid and not "Unknown"
  if (fallbackName) {
    const trimmed = fallbackName.trim();
    if (trimmed && !trimmed.toLowerCase().includes("unknown")) {
      return trimmed;
    }
  }

  // 4. Default: Return clean Course Code itself (NEVER "Unknown Course")
  return rawCode;
}
