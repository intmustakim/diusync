import type {
  Contributor,
  ContributorForm,
  ContributorFormFieldMap,
  ContributorFormQuestion,
  ContributorFormResponse,
  FormQuestionType,
} from "./types";

const SLUG_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

/**
 * Generates an 8-character random alphanumeric slug (letters + digits)
 * for `/contributor/form/{slug}` URLs.
 */
export function generateFormSlug(length = 8): string {
  let out = "";
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += SLUG_CHARS[bytes[i] % SLUG_CHARS.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += SLUG_CHARS[Math.floor(Math.random() * SLUG_CHARS.length)];
  }
  return out;
}

export function normalizeFormSlug(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
}

export function isValidFormSlug(slug: string): boolean {
  return /^[a-z0-9]{8}$/i.test(slug.trim());
}

export function isDiuEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@(?:[a-z0-9-]+\.)*diu\.edu\.bd$/i.test(clean);
}

export function createQuestionId(): string {
  return `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export interface QuestionTypeOption {
  type: FormQuestionType;
  label: string;
  hint: string;
  hasOptions?: boolean;
  isLayout?: boolean;
}

export const FORM_QUESTION_TYPES: QuestionTypeOption[] = [
  { type: "short_text", label: "Short Answer", hint: "Single-line text input" },
  { type: "paragraph", label: "Paragraph", hint: "Multi-line detailed response" },
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    hint: "Single choice radio options",
    hasOptions: true,
  },
  {
    type: "checkboxes",
    label: "Checkboxes",
    hint: "Select multiple options",
    hasOptions: true,
  },
  {
    type: "dropdown",
    label: "Dropdown",
    hint: "Compact select menu",
    hasOptions: true,
  },
  { type: "linear_scale", label: "Linear Scale", hint: "Numeric rating scale (e.g. 1–5)" },
  { type: "email", label: "Email", hint: "Validated email address" },
  { type: "url", label: "Link / URL", hint: "GitHub, LinkedIn, or website URL" },
  { type: "phone", label: "Phone / WhatsApp", hint: "Contact number input" },
  { type: "date", label: "Date", hint: "Calendar date picker" },
  { type: "time", label: "Time", hint: "Time selector" },
  { type: "file_upload", label: "Image / Photo Upload", hint: "Uploads image directly to DIUSync" },
  {
    type: "section",
    label: "Section Divider",
    hint: "Group fields under a new header",
    isLayout: true,
  },
];

export const CONTRIBUTOR_FIELD_MAPPINGS: Array<{
  value: ContributorFormFieldMap;
  label: string;
}> = [
  { value: "", label: "No automatic profile mapping" },
  { value: "name", label: "Map to Contributor Name" },
  { value: "role", label: "Map to Project Role" },
  { value: "department", label: "Map to Department" },
  { value: "batch", label: "Map to Batch" },
  { value: "designation", label: "Map to Designation" },
  { value: "description", label: "Map to Bio / Contribution" },
  { value: "imageUrl", label: "Map to Profile Photo" },
  { value: "githubUrl", label: "Map to GitHub URL" },
  { value: "linkedinUrl", label: "Map to LinkedIn URL" },
  { value: "portfolioUrl", label: "Map to Portfolio URL" },
  { value: "messageUrl", label: "Map to Facebook / Contact Link" },
  { value: "email", label: "Map to Contact Email" },
];

export const CORE_TEAM_ROLES = [
  "Department Routine Contributor",
  "Academic Information Contributor",
  "Department Coordinator",
  "Bug Hunter",
  "Quality Assurance (QA) Tester",
  "Community Moderator",
  "Content & Academic Resource Contributor",
] as const;

export const SUPPORTING_CREATIVE_ROLES = [
  "Graphics Designer",
  "UI/UX Designer",
  "Frontend Contributor",
  "Content Writer",
  "Social Media Manager",
  "Research Contributor",
  "Technical Support",
] as const;

export const ALL_RECRUITMENT_ROLES = [
  ...CORE_TEAM_ROLES,
  ...SUPPORTING_CREATIVE_ROLES,
];

export const DIU_DEPARTMENTS = [
  "SWE",
  "CSE",
  "EEE",
  "CIS",
  "NFE",
  "F&B",
  "THM",
  "BBA",
  "ENG",
  "Law",
  "Architecture",
  "Civil",
  "Pharmacy",
  "Public Health",
  "Multimedia & Creative Technology",
  "ESDM",
  "Real Estate",
  "Other",
];

export interface FormPresetTemplate {
  id: string;
  name: string;
  description: string;
  build: () => Omit<ContributorForm, "id" | "slug" | "createdAt" | "updatedAt">;
}

export const FORM_PRESET_TEMPLATES: FormPresetTemplate[] = [
  {
    id: "contributor-apply",
    name: "DIUSync Contributor Recruitment Form",
    description:
      "Complete recruitment form with Core Team & Supporting/Creative Roles, Phone/WhatsApp/Telegram/FB/Instagram, verified email OTP, and photo upload.",
    build: () => ({
      title: "DIUSync is Recruiting! | Join Our Contributor Team",
      description:
        "Be part of something bigger. Build, improve, and grow with DIUSync!\n\nRecruitment is open to dedicated, responsible, and enthusiastic students from ALL DEPARTMENTS. Beginners are welcome — pick any Core Team or Supporting/Creative role below.",
      badgeLabel: "DIUSync Recruitment",
      status: "active",
      closedMessage: "Applications for this recruitment cycle are currently closed. Stay tuned for the next intake.",
      confirmationMessage:
        "Thank you for applying to join DIUSync! Our core maintainers will review your submission and reach out via email or WhatsApp soon.",
      collectEmail: true,
      verifyEmailOtp: true,
      limitOneResponse: false,
      showProgressBar: true,
      responseCount: 0,
      questions: [
        {
          id: "q_sec_basic",
          type: "section",
          title: "Student & Academic Identity",
          description: "Your academic identity across DIU departments, batches, and sections.",
          required: false,
          enabled: true,
        },
        {
          id: "q_name",
          type: "short_text",
          title: "Full Name",
          placeholder: "e.g. Abidul Islam Safat",
          required: true,
          enabled: true,
          mapToContributorField: "name",
        },
        {
          id: "q_student_id",
          type: "short_text",
          title: "DIU Student ID",
          description: "Enter your full university ID number.",
          placeholder: "e.g. 241-35-XXX",
          required: true,
          enabled: true,
        },
        {
          id: "q_dept",
          type: "dropdown",
          title: "Department",
          description: "Open to students from ALL DEPARTMENTS.",
          required: true,
          enabled: true,
          options: DIU_DEPARTMENTS,
          disabledOptions: [],
          mapToContributorField: "department",
        },
        {
          id: "q_batch",
          type: "short_text",
          title: "Batch & Section",
          description: "Enter your batch and section (e.g. Batch 48 - Sec K).",
          placeholder: "e.g. Batch 48 - Sec K",
          required: true,
          enabled: true,
          mapToContributorField: "batch",
        },
        {
          id: "q_sec_contact",
          type: "section",
          title: "Contact Numbers & Social Profiles",
          description: "Provide your active communication channels so our team can coordinate with you.",
          required: false,
          enabled: true,
        },
        {
          id: "q_phone",
          type: "phone",
          title: "Phone / Mobile Number",
          placeholder: "e.g. +880 1XXX-XXXXXX",
          required: true,
          enabled: true,
        },
        {
          id: "q_whatsapp",
          type: "phone",
          title: "WhatsApp Number",
          description: "Used for contributor group onboarding and fast routine updates.",
          placeholder: "e.g. +880 1XXX-XXXXXX",
          required: true,
          enabled: true,
        },
        {
          id: "q_telegram",
          type: "short_text",
          title: "Telegram Number or Username",
          placeholder: "e.g. @username or +880 1XXX-XXXXXX",
          required: false,
          enabled: true,
        },
        {
          id: "q_facebook",
          type: "url",
          title: "Facebook Profile URL",
          placeholder: "https://facebook.com/username",
          required: true,
          enabled: true,
          mapToContributorField: "messageUrl",
        },
        {
          id: "q_instagram",
          type: "short_text",
          title: "Instagram Profile Link or Handle",
          placeholder: "https://instagram.com/username or @username",
          required: false,
          enabled: true,
        },
        {
          id: "q_github",
          type: "url",
          title: "GitHub Profile URL (Optional)",
          placeholder: "https://github.com/username",
          required: false,
          enabled: true,
          mapToContributorField: "githubUrl",
        },
        {
          id: "q_linkedin",
          type: "url",
          title: "LinkedIn Profile URL (Optional)",
          placeholder: "https://linkedin.com/in/username",
          required: false,
          enabled: true,
          mapToContributorField: "linkedinUrl",
        },
        {
          id: "q_sec_roles",
          type: "section",
          title: "Open Positions — Core & Supporting Roles",
          description: "Select your primary position plus any additional roles you are interested in contributing to.",
          required: false,
          enabled: true,
        },
        {
          id: "q_role",
          type: "multiple_choice",
          title: "Primary Position You're Applying For",
          description: "Choose your main role across our Core Team or Supporting & Creative Teams.",
          required: true,
          enabled: true,
          options: ALL_RECRUITMENT_ROLES,
          disabledOptions: [],
          allowOther: true,
          mapToContributorField: "role",
        },
        {
          id: "q_core_roles",
          type: "checkboxes",
          title: "Core Team Positions (Optional Additional Selection)",
          description: "Check any Core Team positions you'd like to collaborate on.",
          required: false,
          enabled: true,
          options: [...CORE_TEAM_ROLES],
          disabledOptions: [],
          allowOther: false,
        },
        {
          id: "q_creative_roles",
          type: "checkboxes",
          title: "Supporting & Creative Roles (Optional Additional Selection)",
          description: "Check any Creative, Design, Content, or Support roles you'd like to help with.",
          required: false,
          enabled: true,
          options: [...SUPPORTING_CREATIVE_ROLES],
          disabledOptions: [],
          allowOther: true,
        },
        {
          id: "q_sec_profile",
          type: "section",
          title: "Experience, Availability & Photo",
          description: "Beginners are welcome — tell us why you'd like to join DIUSync!",
          required: false,
          enabled: true,
        },
        {
          id: "q_bio",
          type: "paragraph",
          title: "Skills, Past Work, or Why You Want to Join DIUSync",
          placeholder: "Describe your skills, ideas, past projects, or how you want to help students in your department...",
          required: true,
          enabled: true,
          mapToContributorField: "description",
        },
        {
          id: "q_hours",
          type: "linear_scale",
          title: "Weekly Availability Commitment",
          required: false,
          enabled: true,
          scaleMin: 1,
          scaleMax: 5,
          scaleMinLabel: "Casual (1–2 hrs/wk)",
          scaleMaxLabel: "Very Active (5+ hrs/wk)",
        },
        {
          id: "q_photo",
          type: "file_upload",
          title: "Profile Photo (Optional)",
          description: "Upload a clean portrait photo if you'd like it featured on the Contributors wall.",
          required: false,
          enabled: true,
          mapToContributorField: "imageUrl",
        },
      ],
    }),
  },
  {
    id: "tester-survey",
    name: "Beta Tester & Feedback Form",
    description: "Collect structured user feedback, feature votes, and ratings from DIU students.",
    build: () => ({
      title: "DIU Sync Community Feedback & Feature Survey",
      description:
        "Help shape upcoming releases of DIU Sync by sharing your experience and feature priorities.",
      badgeLabel: "Community Survey",
      status: "active",
      closedMessage: "This survey has closed. Thank you for participating!",
      confirmationMessage: "Your feedback has been recorded. Thank you for supporting DIU Sync!",
      collectEmail: false,
      verifyEmailOtp: false,
      limitOneResponse: false,
      showProgressBar: true,
      responseCount: 0,
      questions: [
        {
          id: "q_name",
          type: "short_text",
          title: "Your Name",
          placeholder: "e.g. Tanvir Hasan",
          required: true,
          mapToContributorField: "name",
        },
        {
          id: "q_dept",
          type: "short_text",
          title: "Department & Batch",
          placeholder: "e.g. SWE 48-K",
          required: true,
          mapToContributorField: "department",
        },
        {
          id: "q_rating",
          type: "linear_scale",
          title: "How useful is DIU Sync in your daily semester workflow?",
          required: true,
          scaleMin: 1,
          scaleMax: 5,
          scaleMinLabel: "Needs Work",
          scaleMaxLabel: "Essential Daily Tool",
        },
        {
          id: "q_features",
          type: "checkboxes",
          title: "Which features do you use the most?",
          required: false,
          options: [
            "Class & Exam Routine",
            "Routine Matcher",
            "Cover Page & Word Editor",
            "Faculty & CR Directory",
            "CGPA Calculator",
            "Bus Transport Schedule",
          ],
          allowOther: true,
        },
        {
          id: "q_notes",
          type: "paragraph",
          title: "Any feature request or improvement suggestion?",
          placeholder: "Share any ideas or issues...",
          required: false,
          mapToContributorField: "description",
        },
      ],
    }),
  },
  {
    id: "blank",
    name: "Blank Form",
    description: "Start clean with a single short-answer question and customize everything.",
    build: () => ({
      title: "Untitled Contributor Form",
      description: "Please fill out the form details below.",
      badgeLabel: "DIUSync Form",
      status: "active",
      closedMessage: "This form is no longer accepting responses.",
      confirmationMessage: "Thank you! Your response has been submitted.",
      collectEmail: true,
      verifyEmailOtp: true,
      limitOneResponse: false,
      showProgressBar: true,
      responseCount: 0,
      questions: [
        {
          id: createQuestionId(),
          type: "short_text",
          title: "Full Name",
          placeholder: "Enter your full name",
          required: true,
          mapToContributorField: "name",
        },
      ],
    }),
  },
];

/**
 * Formats an answer value cleanly as display text.
 */
export function formatAnswerValue(val: string | string[] | undefined): string {
  if (val === undefined || val === null) return "—";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  const s = String(val).trim();
  return s || "—";
}

/**
 * Builds a pre-filled Contributor object from a form response using mapped fields
 * or fallback keyword matching on question titles.
 */
export function extractContributorFromResponse(
  form: ContributorForm,
  response: ContributorFormResponse
): Omit<Contributor, "id"> {
  const out: Record<string, string> = {};

  for (const q of form.questions || []) {
    if (q.type === "section") continue;
    const rawVal = response.answers?.[q.id];
    const strVal = Array.isArray(rawVal) ? rawVal.join(", ") : String(rawVal || "").trim();
    if (!strVal) continue;

    let key = q.mapToContributorField;
    if (!key) {
      const t = q.title.toLowerCase();
      if (t.includes("name")) key = "name";
      else if (t.includes("role") || t.includes("contribution")) key = "role";
      else if (t.includes("department") || t.includes("dept")) key = "department";
      else if (t.includes("batch")) key = "batch";
      else if (t.includes("designation")) key = "designation";
      else if (t.includes("github")) key = "githubUrl";
      else if (t.includes("linkedin")) key = "linkedinUrl";
      else if (t.includes("facebook") || t.includes("fb")) key = "messageUrl";
      else if (t.includes("portfolio") || t.includes("website")) key = "portfolioUrl";
      else if (t.includes("photo") || t.includes("avatar") || t.includes("image")) key = "imageUrl";
      else if (t.includes("bio") || t.includes("about") || t.includes("improve")) key = "description";
    }

    if (key && !out[key]) {
      out[key] = strVal;
    }
  }

  return {
    name: out.name || response.submitterName || "New Contributor",
    role: out.role || "Contributor",
    department: out.department || "SWE",
    batch: out.batch || "",
    designation: out.designation || "",
    description: out.description || "",
    imageUrl: out.imageUrl || "",
    githubUrl: out.githubUrl || "",
    linkedinUrl: out.linkedinUrl || "",
    portfolioUrl: out.portfolioUrl || "",
    messageUrl: out.messageUrl || "",
    isLead: false,
    isAdvisor: false,
    active: true,
  };
}

/**
 * Builds normalized headers and rows for spreadsheet/CSV/TSV exports.
 */
export function buildResponsesTable(
  form: ContributorForm,
  responses: ContributorFormResponse[]
): { headers: string[]; rows: string[][] } {
  const questions = (form.questions || []).filter((q) => q.type !== "section");
  const headers = [
    "Response ID",
    "Submitted At",
    "Moderation Status",
    ...(form.collectEmail ? ["Submitter Email", "Email Verified"] : []),
    ...questions.map((q) => q.title),
    "Admin Note",
  ];

  const rows = responses.map((r) => {
    const dt = r.submittedAt ? new Date(r.submittedAt).toISOString() : "";
    return [
      r.id || "",
      dt,
      r.status || "pending",
      ...(form.collectEmail
        ? [r.submitterEmail || "", r.emailVerified ? "Verified" : "No"]
        : []),
      ...questions.map((q) => formatAnswerValue(r.answers?.[q.id])),
      r.adminNote || "",
    ].map((cell) => String(cell ?? ""));
  });

  return { headers, rows };
}

/**
 * Builds an RFC-4180 compliant CSV string of all responses for a form.
 */
export function buildResponsesCsv(
  form: ContributorForm,
  responses: ContributorFormResponse[]
): string {
  const { headers, rows } = buildResponsesTable(form, responses);
  const escapeCsv = (cell: string) => `"${cell.replace(/"/g, '""')}"`;

  return [
    headers.map(escapeCsv).join(","),
    ...rows.map((cols) => cols.map(escapeCsv).join(",")),
  ].join("\r\n");
}

/**
 * Builds a clean Tab-Separated Values (TSV) string suitable for pasting directly into Google Sheets.
 */
export function buildResponsesTsv(
  form: ContributorForm,
  responses: ContributorFormResponse[]
): string {
  const { headers, rows } = buildResponsesTable(form, responses);
  const cleanCell = (cell: string) =>
    cell.replace(/\t/g, " ").replace(/\r?\n/g, " | ");

  return [
    headers.map(cleanCell).join("\t"),
    ...rows.map((cols) => cols.map(cleanCell).join("\t")),
  ].join("\n");
}
