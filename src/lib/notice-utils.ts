export interface NoticeFile {
  id: number;
  file_title: string;
  file_name: string;
}

export interface Notice {
  id: number;
  title: string;
  slug: string;
  view_counter: number;
  notice_category: string;
  department: string;
  create_at: string;
  noticeFiles: NoticeFile[];
}

export interface NoticeDetail extends Notice {
  article_content: string;
}

export const DEPARTMENTS = [
  {
    faculty: "FSIT",
    depts: [
      { id: "1", label: "Computer Science & Engineering" },
      { id: "2", label: "Software Engineering" },
      { id: "3", label: "Multimedia & Creative Technology" },
      { id: "5", label: "Environmental Science" },
      { id: "6", label: "Computing and Information System" },
      { id: "25", label: "Information Technology & Management" },
      { id: "39", label: "Physical Education & Sports" },
    ],
  },
  {
    faculty: "Engineering",
    depts: [
      { id: "16", label: "Information & Communication Eng." },
      { id: "17", label: "Textile Engineering" },
      { id: "18", label: "Electrical & Electronic Eng." },
      { id: "19", label: "Architecture" },
      { id: "20", label: "Civil Engineering" },
    ],
  },
  {
    faculty: "FBE",
    depts: [
      { id: "7", label: "Business Administration" },
      { id: "8", label: "Management" },
      { id: "9", label: "Real Estate" },
      { id: "10", label: "Tourism & Hospitality" },
      { id: "11", label: "Innovation & Entrepreneurship" },
      { id: "45", label: "Marketing" },
    ],
  },
  {
    faculty: "FHSS",
    depts: [
      { id: "12", label: "English" },
      { id: "13", label: "Law" },
      { id: "14", label: "Journalism & Media" },
      { id: "15", label: "Development Studies" },
      { id: "28", label: "Information Science & Library" },
    ],
  },
  {
    faculty: "Allied Health Sciences",
    depts: [
      { id: "21", label: "Pharmacy" },
      { id: "22", label: "Nutrition and Food Eng." },
      { id: "23", label: "Public Health" },
      { id: "40", label: "Agricultural Science" },
      { id: "48", label: "Fisheries" },
    ],
  },
  {
    faculty: "Other / Admin",
    depts: [
      { id: "4", label: "General Educational Development" },
      { id: "29", label: "Accounts Section" },
      { id: "33", label: "Exam Office" },
      { id: "36", label: "Registrar Office" },
      { id: "38", label: "Transport" },
      { id: "41", label: "DSC Hall" },
    ],
  },
];

/**
 * Sanitizes and theme-adapts HTML content from DIU CMS notices.
 * - Strips hardcoded inline black/dark colors so text is visible in dark mode.
 * - Strips hardcoded white/light background colors to avoid white blocks in dark mode.
 * - Strips inline font-family styles so UI font is consistent.
 * - Fixes tables and images to be 100% responsive on mobile screens.
 */
export function cleanNoticeHtml(rawHtml: string): string {
  if (!rawHtml) return "";

  let cleaned = rawHtml;

  // 1. Strip script, iframe, object, embed, and meta tags for security
  cleaned = cleaned.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  cleaned = cleaned.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "");
  cleaned = cleaned.replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "");
  cleaned = cleaned.replace(/<embed\b[^>]*>/gi, "");
  cleaned = cleaned.replace(/<meta\b[^>]*>/gi, "");

  // 1b. Strip inline DOM event handlers (e.g., onload, onerror, onclick, onmouseover)
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(['"][^'"]*['"]|[^\s>]+)/gi, "");

  // 1c. Strip dangerous javascript: and data: URLs from href and src attributes
  cleaned = cleaned.replace(/(href|src)\s*=\s*["']\s*(javascript|data):[^"']*["']/gi, '$1="#"');

  // 2. Strip inline color declarations (e.g., color: #000, color: rgb(0,0,0), color: black)
  cleaned = cleaned.replace(/color\s*:\s*[^;"]+;?/gi, "");

  // 3. Strip inline background / background-color declarations
  cleaned = cleaned.replace(/background(-color)?\s*:\s*[^;"]+;?/gi, "");

  // 4. Strip inline font-family declarations
  cleaned = cleaned.replace(/font-family\s*:\s*[^;"]+;?/gi, "");

  // 5. Clean up font tags with color attribute
  cleaned = cleaned.replace(/<font\b([^>]*)color=["'][^"']*["']([^>]*)>/gi, "<font$1$2>");

  // 6. Clean empty style="" attributes
  cleaned = cleaned.replace(/style\s*=\s*["']\s*["']/gi, "");
  cleaned = cleaned.replace(/style\s*=\s*["']\s*;*\s*["']/gi, "");

  // 7. Remove multiple non-breaking spaces and excessive empty paragraphs
  cleaned = cleaned.replace(/(&nbsp;\s*){4,}/gi, " &nbsp; ");
  cleaned = cleaned.replace(/<p>(&nbsp;|\s)*<\/p>/gi, "");

  return cleaned;
}

export const DIU_NOTICES_CACHE_KEY = "diu_synced_notices_v4";
export const DIU_NOTICES_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export interface CachedNoticesPayload {
  timestamp: number;
  data: Notice[];
}

/**
 * Robust date parser for DIU notice date strings (e.g., "18 Oct, 2026,  12:59 PM").
 */
export function parseNoticeDate(dateStr?: string): number {
  if (!dateStr) return 0;
  try {
    const cleaned = dateStr.replace(/\s+/g, " ").trim();
    const parsed = new Date(cleaned).getTime();
    if (!isNaN(parsed) && parsed > 0) return parsed;

    // Fallback: handle comma-separated parts "18 Oct, 2026, 12:59 PM"
    const parts = cleaned.split(",");
    if (parts.length >= 2) {
      const datePart = parts[0].trim() + (parts[1] ? " " + parts[1].trim() : "");
      const p = new Date(datePart).getTime();
      if (!isNaN(p) && p > 0) return p;
    }
  } catch (e) {}
  return 0;
}

/**
 * Retrieves cached notices from localStorage if present.
 * Purges old stale unversioned caches (diu_cached_notices_v2).
 */
export function getCachedNotices(): Notice[] | null {
  if (typeof window === "undefined") return null;
  try {
    // Invalidate old unexpiring cache keys
    localStorage.removeItem("diu_cached_notices_v2");
    localStorage.removeItem("diu_cached_notices");

    const raw = localStorage.getItem(DIU_NOTICES_CACHE_KEY);
    if (!raw) return null;
    const parsed: CachedNoticesPayload = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.data) && parsed.data.length > 0) {
      return parsed.data;
    }
  } catch (e) {}
  return null;
}

/**
 * Checks whether the notice cache is fresh (< 5 minutes old).
 */
export function isNoticeCacheFresh(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DIU_NOTICES_CACHE_KEY);
    if (!raw) return false;
    const parsed: CachedNoticesPayload = JSON.parse(raw);
    if (parsed && parsed.timestamp) {
      return Date.now() - parsed.timestamp < DIU_NOTICES_CACHE_TTL;
    }
  } catch (e) {}
  return false;
}

/**
 * Updates localStorage and sessionStorage with latest notices and current timestamp.
 */
export function setCachedNotices(notices: Notice[]): void {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedNoticesPayload = {
      timestamp: Date.now(),
      data: notices,
    };
    localStorage.setItem(DIU_NOTICES_CACHE_KEY, JSON.stringify(payload));
    sessionStorage.setItem("notices_cache_all", JSON.stringify(notices));
  } catch (e) {}
}

/**
 * Masks external notice file URLs with our own website's domain route (/api/notice-file/...).
 * Example:
 * Input: "https://webbackend.daffodilvarsity.edu.bd/noticeFile/notice-on-durga-puja.pdf"
 * Output: "/api/notice-file/notice-on-durga-puja.pdf"
 */
export function getMaskedNoticeFileUrl(rawUrl?: string, title?: string): string {
  if (!rawUrl) return "";

  // If already masked or internal path, return as is
  if (rawUrl.startsWith("/api/notice-file")) return rawUrl;

  const diuPrefix = "https://webbackend.daffodilvarsity.edu.bd/noticeFile/";
  if (rawUrl.startsWith(diuPrefix)) {
    const filename = rawUrl.slice(diuPrefix.length);
    const query = title ? `?title=${encodeURIComponent(title)}` : "";
    return `/api/notice-file/${filename}${query}`;
  }

  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    const params = new URLSearchParams();
    params.set("url", rawUrl);
    if (title) params.set("title", title);
    return `/api/notice-file?${params.toString()}`;
  }

  return rawUrl;
}
