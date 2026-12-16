export type DayName =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export const DAY_ORDER: DayName[] = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

/** Class routine or exam routine (mid / final). */
export type RoutineType = "class" | "exam";
export type ExamTerm = "mid" | "final";

export interface ClassEntry {
  id: string;
  day: DayName | string;
  date?: string | null;
  startTime: string | null;
  endTime: string | null;

  courseCode: string | null;
  courseName: string | null;
  major?: string | null;
  slot?: string | null;

  /** Resolved full name from faculty DB — never set by parser */
  teacher: string | null;
  /** Raw Teacher column value from Excel — always the faculty initial/code */
  teacherInitials?: string | null;
  /** Canonical alias for teacherInitials — raw Teacher cell preserved verbatim */
  facultyCode?: string | null;

  room: string | null;
  rawRoom?: string | null;

  batch: string;
  section: string;
  labSection?: string | null;
  department?: string;
  isCounseling?: boolean;

  confidence?: number;
  status?: 
    | "approved"
    | "pending"
    | "rejected"
    | "PARSED"
    | "UNPARSED"
    | "MISSING_FACULTY"
    | "MISSING_ROOM"
    | "MISSING_TIME"
    | "MULTI_ROOM_CONFLICT"
    | "CONFLICT";

  /** Full source traceability from SWE V2 parser */
  source?: {
    sheet?: string;
    classCell?: string;
    courseCell?: string;
    teacherCell?: string;
    timeHeaderCell?: string;
    /** @deprecated use classCell */ roomCell?: string;
    /** @deprecated use teacherCell */ facultyCell?: string;
    timeCell?: string;
  };

  /** Raw cell values before normalization — for admin debug view */
  raw?: {
    class?: string;
    course?: string;
    teacher?: string;
  };

  /** Structured time detail */
  time?: {
    original: string;
    start: string;
    end: string;
  } | null;

  sourcePage?: number | null;
}

/** Validation report returned by the parser, shown in the dashboard. */
export interface ParseReport {
  total_course_cells: number;
  records_extracted: number;
  parsed: number;
  unparsed: number;
  missing_faculty: number;
  missing_room: number;
  missing_time: number;
  conflicts: number;
  source_coverage: number;  // percentage 0-100
  batch_count: number;
  section_count: number;
}

export interface RoutineVersionMeta {
  id: string;
  semester: string;
  academicYear: string;
  uploadedAt: number;
  uploadedBy: string;
  sourceDocument?: string | null;
  status: "draft" | "published" | "archived";
  isActive: boolean;
  /** Department this routine belongs to. */
  department?: string;
  departmentName?: string;
  effectiveFrom?: string;
  /** When true the version stays saved but is not shown to students. */
  hidden?: boolean;
  label?: string;
  /** Class routine (default) or exam routine. */
  routineType?: RoutineType;
  examTerm?: ExamTerm;
  /** Millisecond timestamp when the last exam finishes. */
  examEndsAt?: number | null;
  batchCount?: number;
  sectionCount?: number;
}

export interface SectionData {
  classes: Record<string, ClassEntry>;
}

export interface RoutineVersion {
  metadata: RoutineVersionMeta;
  batches: Record<string, { sections: Record<string, SectionData> }>;
}

export interface Course {
  id: string;
  courseCode: string;
  courseName: string;
  shortName?: string;
  department?: string;
  active?: boolean;
}

export interface CounselingHour {
  id: string;
  day: string;
  time: string; // e.g. "08:30 am - 10:00 am"
  room?: string;
}

export interface Teacher {
  id: string;
  name: string;
  initial: string;
  email?: string;
  number?: string;
  designation?: string;
  department?: string;
  active?: boolean;
  imageUrl?: string;
  counselingEnabled?: boolean;
  counselingHours?: CounselingHour[];
}

export interface Room {
  id: string;
  roomNumber: string;
  building?: string;
  floor?: string;
  capacity?: string;
  active?: boolean;
}

export interface Contributor {
  id: string;
  name: string;
  role: string;
  imageUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  messageUrl?: string;
  isLead?: boolean;
  isAdvisor?: boolean;
  active?: boolean;
  designation?: string;
  description?: string;
  department?: string;
  batch?: string;
  quote?: string;
  roleIcon?: string;
  skills?: Array<{ icon: string; label: string }>;
}

export type FormQuestionType =
  | "short_text"
  | "paragraph"
  | "multiple_choice"
  | "checkboxes"
  | "dropdown"
  | "linear_scale"
  | "date"
  | "time"
  | "email"
  | "url"
  | "phone"
  | "file_upload"
  | "section";

export type ContributorFormFieldMap =
  | ""
  | "name"
  | "role"
  | "department"
  | "batch"
  | "designation"
  | "description"
  | "imageUrl"
  | "githubUrl"
  | "linkedinUrl"
  | "portfolioUrl"
  | "messageUrl"
  | "email";

export interface ContributorFormQuestion {
  id: string;
  type: FormQuestionType;
  title: string;
  description?: string;
  required: boolean;
  enabled?: boolean;
  placeholder?: string;
  options?: string[];
  disabledOptions?: string[];
  allowOther?: boolean;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  mapToContributorField?: ContributorFormFieldMap;
}

export type ContributorFormStatus = "active" | "closed" | "draft";

export interface ContributorForm {
  id: string;
  slug: string;
  title: string;
  description: string;
  badgeLabel?: string;
  status: ContributorFormStatus;
  closedMessage?: string;
  confirmationMessage: string;
  collectEmail?: boolean;
  verifyEmailOtp?: boolean;
  limitOneResponse?: boolean;
  showProgressBar?: boolean;
  questions: ContributorFormQuestion[];
  responseCount?: number;
  createdAt: number;
  updatedAt: number;
}

export type FormResponseStatus = "pending" | "reviewed" | "approved" | "rejected";

export interface ContributorFormResponse {
  id: string;
  formId: string;
  slug: string;
  answers: Record<string, string | string[]>;
  submitterName?: string;
  submitterEmail?: string;
  emailVerified?: boolean;
  status: FormResponseStatus;
  adminNote?: string;
  promotedContributorId?: string | null;
  submittedAt: number;
  moderatedAt?: number;
}

export interface UploadedDocument {
  id: string;
  filename: string;
  fileType: string;
  size: number;
  uploadedAt: number;
  uploadedBy: string;
  storagePath?: string;
  downloadURL?: string;
  department?: string;
  status: "uploaded" | "processing" | "extracted" | "published" | "failed";
  error?: string | null;
  routineVersionId?: string | null;
  pages?: number | null;
  method?: string;
  /** Class routine or exam routine chosen at upload time. */
  routineType?: RoutineType;
  examTerm?: ExamTerm;
}

export interface FooterLink {
  id?: string;
  label: string;
  url: string;
  icon?: string;
  target?: string;
}

export interface FooterSection {
  id?: string;
  title: string;
  links: FooterLink[];
}

export interface ContactConfig {
  title: string;
  email: string;
  phone: string;
  whatsapp?: string;
  facebook?: string;
  telegram?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  address?: string;
  receiveEmail?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  category: string;
  subject?: string;
  message: string;
  imageUrl?: string;
  createdAt: number;
  read?: boolean;
}

export type FeedbackCategory =
  | "suggestion"
  | "feature"
  | "bug"
  | "appreciation"
  | "uiux"
  | "other";

export type FeedbackStatus = "pending" | "approved" | "rejected";

export type FeedbackRole = "student" | "cr" | "faculty" | "alumni" | "visitor";

export interface FeedbackItem {
  id: string;
  name: string;
  email?: string;
  studentId?: string;
  department?: string;
  role?: FeedbackRole;
  category: FeedbackCategory;
  rating: number; // 1 to 5
  title: string;
  message: string;
  status: FeedbackStatus;
  isFeatured?: boolean;
  adminReply?: string;
  adminRepliedAt?: number;
  adminRepliedBy?: string;
  createdAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
}

export interface FeedbackConfig {
  enabled?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
  heroBadge?: string;
  heroCtaText?: string;
  helpDeskTitle?: string;
  helpDeskSubtitle?: string;
  telegramLink?: string;
  telegramText?: string;
  whatsappNumber?: string;
  whatsappText?: string;
  supportEmail?: string;
  bugReportLink?: string;
  bugReportText?: string;
  bannerBadge?: string;
  bannerHeading?: string;
  bannerSubtitle?: string;
  bannerButtonText?: string;
  responseTimeText?: string;
  satisfactionRateText?: string;
  reviewsWallTitle?: string;
  reviewsWallSubtitle?: string;
}

export type MaintenanceLockMode = "full_lock" | "page_off" | "partial_lock";

export interface MaintenanceConfig {
  enabled: boolean;
  lockMode?: MaintenanceLockMode;
  title: string;
  message: string;
  timerEndsAt?: number | null; // Milliseconds timestamp
  lockedPages?: string[]; // e.g. ["home", "routine", "exams", "questionbank", "handnotes", "transport", "empty-rooms", "faculty", "cgpa", "blood-donors"]
  allowAdminBypass?: boolean;
  bypassKey?: string;
  isFestival?: boolean;
}

export interface SiteConfig {
  notesUploadRateLimitEnabled?: boolean;
  branding: {
    siteName: string;
    university: string;
    department: string;
    motto: string;
    logoUrl: string;
    posterLogoUrl?: string;
    faviconUrl: string;
    creditText?: string;
  };
  homepage: {
    eyebrow: string;
    heading: string;
    highlight: string;
    subtitle: string;
    ctaText: string;
    heroImageUrl: string;
  };
  search: {
    placeholder: string;
    examples: string[];
  };
  features: { title: string; description: string }[];
  routine: {
    title: string;
    subtitle: string;
    notice: string;
    footerNotice: string;
  };
  footer: {
    heading: string;
    description: string;
    links: { label: string; url: string }[];
    sections?: FooterSection[];
    copyright: string;
    developedBy?: string;
  };
  messages: {
    loading: string;
    notFound: string;
    noRoutine: string;
    error: string;
    aiProcessing: string;
    freeToday: string;
  };
  about: { title: string; description: string };
  contact: ContactConfig;
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
  };
  theme: {
    light: {
      primary: string;
      secondary: string;
      accent: string;
      background: string;
      foreground: string;
    };
    dark: {
      primary: string;
      secondary: string;
      accent: string;
      background: string;
      foreground: string;
    };
    radius: string;
  };
  maintenance?: MaintenanceConfig;
  examMode?: {
    enabled: boolean;
    term?: ExamTerm | "all";
    notice?: string;
    updatedAt?: number;
    updatedBy?: string;
  };
  promotion?: PromotionConfig;
  feedback?: FeedbackConfig;
  announcement: string;
  imgbbApiKey?: string;
}

export interface PromotionPackage {
  id: string;
  name: string;
  tagline: string;
  price: string;
  duration: string;
  features: string[];
  popular?: boolean;
  badge?: string;
}

export interface PromotionRequest {
  id: string;
  brandName: string;
  contactName: string;
  phone: string;
  email: string;
  websiteUrl?: string;
  packageId: string;
  packageName: string;
  packagePrice?: string;
  packageDuration?: string;
  notes?: string;
  imageUrl?: string;
  bannerImageUrl?: string;
  status: "pending" | "contacted" | "approved" | "rejected";
  createdAt: number;
  reviewedAt?: number;
}

export interface PromotionConfig {
  enabled: boolean;
  imageUrl: string;
  primaryBadge: string;
  secondaryBadge: string;
  title: string;
  description: string;
  buttonText: string;
  buttonLink: string;

  headlineTitle?: string;
  headlineSubtitle?: string;
  policyNotes?: string[];
  packages?: PromotionPackage[];
  contactEmail?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  helplineStatusText?: string;
  helplineTitle?: string;
  helplineDescription?: string;
  whatsappButtonText?: string;
}

export interface ExtractedClass {
  day: string | null;
  date?: string | null;
  startTime: string | null;
  endTime: string | null;
  courseCode: string | null;
  courseName: string | null;
  major?: string | null;
  teacher: string | null;
  room: string | null;
  confidence?: number;
}

export interface ExtractionResult {
  department: string | null;
  university: string | null;
  semester: string | null;
  academicYear: string | null;
  batches: {
    batch: string | number;
    sections: { section: string; classes: ExtractedClass[] }[];
  }[];
}

export interface MenuLink {
  id: string;
  title: string;
  description: string;
  url: string;
  iconName: string;
  colorCode: string;
  size?: "short" | "long";
}

export interface MenuSection {
  id: string;
  title: string;
  order: number;
  links: MenuLink[];
}

export interface Note {
  id: string;
  title: string;
  content: string; // HTML string
  updatedAt: number;
  createdAt: number;
}

export interface Broadcast {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "error";
  active: boolean;
  createdAt: number;
  link?: string;
  image?: string;
}

export interface CampaignRecipientRecord {
  email: string;
  status: "pending" | "sent" | "failed";
  sentAt?: string;
  failedAt?: string;
  messageId?: string;
  error?: string;
}

export interface CampaignRecord {
  id: string;
  name: string;
  subject: string;
  senderName: string;
  headline: string;
  content: string;
  ctaText: string;
  ctaUrl: string;
  features?: Array<{
    title: string;
    description: string;
    iconText?: string;
  }>;
  status: "draft" | "running" | "paused" | "completed";
  ratePerMinute: number;
  totalTargeted: number;
  totalSent: number;
  totalFailed: number;
  createdAt: string;
  lastActiveAt?: string;
  recipients?: Record<string, CampaignRecipientRecord>;
}
