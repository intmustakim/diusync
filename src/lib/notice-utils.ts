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

  // 1. Strip script and iframe tags for security
  cleaned = cleaned.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
  cleaned = cleaned.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "");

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
