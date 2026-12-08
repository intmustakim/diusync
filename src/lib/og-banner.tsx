import React from "react";
import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface OgPreviewRow {
  label: string;
  value: string;
  dotColor?: string;
}

export interface OgBannerConfig {
  id: string;
  category: string;
  headlinePrefix: string;
  headlineHighlight: string;
  headlineSuffix?: string;
  description: string;
  path: string;
  accent: string;
  secondaryAccent?: string;
  pills: Array<{ label: string; color: string }>;
  previewTitle: string;
  previewBadge: string;
  previewRows: OgPreviewRow[];
  previewFooterLeft: string;
  previewFooterRight: string;
}

let cachedIconBase64: string | null = null;
let cachedCrestBase64: string | null = null;

function getLogoBase64(): string {
  if (cachedIconBase64 !== null) return cachedIconBase64;
  try {
    const iconPath = path.join(process.cwd(), "public", "icon-192x192.png");
    if (fs.existsSync(iconPath)) {
      cachedIconBase64 = `data:image/png;base64,${fs.readFileSync(iconPath).toString("base64")}`;
      return cachedIconBase64;
    }
  } catch {
    // ignore asset load error
  }
  cachedIconBase64 = "";
  return "";
}

function getDiuCrestBase64(): string {
  if (cachedCrestBase64 !== null) return cachedCrestBase64;
  try {
    const crestPath = path.join(process.cwd(), "public", "diu_crest_clean_white.png");
    if (fs.existsSync(crestPath)) {
      cachedCrestBase64 = `data:image/png;base64,${fs.readFileSync(crestPath).toString("base64")}`;
      return cachedCrestBase64;
    }
  } catch {
    // ignore asset load error
  }
  cachedCrestBase64 = "";
  return "";
}

export const OG_PAGE_CONFIGS: Record<string, OgBannerConfig> = {
  about: {
    id: "about",
    category: "ABOUT PLATFORM",
    headlinePrefix: "Smart campus tools, built",
    headlineHighlight: "for DIU.",
    description:
      "The student-built academic platform uniting live class schedules, exam plans, faculty profiles, and study archives across DIU.",
    path: "/about",
    accent: "#3b82f6",
    secondaryAccent: "#14b8a6",
    pills: [
      { label: "14 Departments", color: "#3b82f6" },
      { label: "Student Built", color: "#22c55e" },
      { label: "Zero Ads Paywall", color: "#eab308" },
      { label: "Open Community", color: "#ec4899" },
    ],
    previewTitle: "Platform Overview",
    previewBadge: "Live Ecosystem",
    previewRows: [
      { label: "Routine & Exam Sync", value: "All Batches", dotColor: "#3b82f6" },
      { label: "Question Bank & Notes", value: "2,700+ Files", dotColor: "#22c55e" },
      { label: "Campus Tools & Rooms", value: "100% Free", dotColor: "#eab308" },
    ],
    previewFooterLeft: "Daffodil International University",
    previewFooterRight: "DIUSync.com",
  },
  academic: {
    id: "academic",
    category: "ACADEMIC HUB",
    headlinePrefix: "Official notices & portal",
    headlineHighlight: "updates.",
    description:
      "Stay synced with semester calendars, registration alerts, DIU exam announcements, and academic deadlines in one dashboard.",
    path: "/academic",
    accent: "#0ea5e9",
    secondaryAccent: "#6366f1",
    pills: [
      { label: "Live Notices", color: "#0ea5e9" },
      { label: "Academic Calendar", color: "#22c55e" },
      { label: "Deadline Alerts", color: "#f59e0b" },
    ],
    previewTitle: "Academic Pulse",
    previewBadge: "Verified",
    previewRows: [
      { label: "Semester Calendar", value: "Synced", dotColor: "#0ea5e9" },
      { label: "Official DIU Notices", value: "Real-Time", dotColor: "#22c55e" },
      { label: "Registration Alerts", value: "Active", dotColor: "#f59e0b" },
    ],
    previewFooterLeft: "Campus Bulletin Board",
    previewFooterRight: "Updated Daily",
  },
  attendance: {
    id: "attendance",
    category: "ATTENDANCE UTILITY",
    headlinePrefix: "Track eligibility & skip",
    headlineHighlight: "safely.",
    description:
      "Calculate your course attendance percentage, monitor DIU 70% exam eligibility, and check how many classes you can miss or need.",
    path: "/attendance",
    accent: "#10b981",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "70% Eligibility Rule", color: "#10b981" },
      { label: "Safe Margin Check", color: "#3b82f6" },
      { label: "Offline Saved", color: "#eab308" },
    ],
    previewTitle: "Eligibility Monitor",
    previewBadge: "70% Target",
    previewRows: [
      { label: "Software Architecture", value: "88.0% • Safe", dotColor: "#10b981" },
      { label: "Database Management", value: "76.5% • Safe", dotColor: "#3b82f6" },
      { label: "Operating Systems", value: "68.0% • +2 Req", dotColor: "#f59e0b" },
    ],
    previewFooterLeft: "Minimum Required: 70%",
    previewFooterRight: "Auto Saved",
  },
  batches: {
    id: "batches",
    category: "BATCH DIRECTORY",
    headlinePrefix: "All departments & batch",
    headlineHighlight: "routines.",
    description:
      "Explore organized batch lists, section groups, and direct timetable links for every department at Daffodil International University.",
    path: "/batches",
    accent: "#6366f1",
    secondaryAccent: "#38bdf8",
    pills: [
      { label: "SWE • CSE • EEE", color: "#6366f1" },
      { label: "BBA • ENG • NFE", color: "#38bdf8" },
      { label: "All Sections", color: "#22c55e" },
    ],
    previewTitle: "Department Index",
    previewBadge: "14 Depts",
    previewRows: [
      { label: "SWE Batches", value: "Sections A–Z", dotColor: "#6366f1" },
      { label: "CSE Batches", value: "Sections A–Z", dotColor: "#38bdf8" },
      { label: "EEE & BBA Batches", value: "Full Roster", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Direct Batch Routing",
    previewFooterRight: "Instant Jump",
  },
  "blood-donors": {
    id: "blood-donors",
    category: "CAMPUS NETWORK",
    headlinePrefix: "Find DIU blood donors",
    headlineHighlight: "fast.",
    description:
      "Connect with verified DIU student donors by blood group, department, and Ashulia/Dhaka availability during medical emergencies.",
    path: "/blood-donors",
    accent: "#ef4444",
    secondaryAccent: "#f97316",
    pills: [
      { label: "All 8 Blood Groups", color: "#ef4444" },
      { label: "Direct Contact", color: "#22c55e" },
      { label: "Campus Volunteers", color: "#f97316" },
    ],
    previewTitle: "Emergency Donor Index",
    previewBadge: "24/7 Community",
    previewRows: [
      { label: "A+ / B+ / O+ Donors", value: "Verified", dotColor: "#ef4444" },
      { label: "AB- / O- Rare Units", value: "Searchable", dotColor: "#f97316" },
      { label: "Donor Registration", value: "Open Now", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "DIU Student Blood Network",
    previewFooterRight: "Save a Life",
  },
  bug: {
    id: "bug",
    category: "ISSUE TRACKER",
    headlinePrefix: "Spot a bug or routine",
    headlineHighlight: "conflict?",
    description:
      "Report broken pages, room mismatches, or UI glitches directly with screenshot attachments to keep DIU Sync reliable.",
    path: "/bug",
    accent: "#f59e0b",
    secondaryAccent: "#ef4444",
    pills: [
      { label: "Screenshot Upload", color: "#f59e0b" },
      { label: "Routine Fix Desk", color: "#3b82f6" },
      { label: "Rapid Triage", color: "#22c55e" },
    ],
    previewTitle: "Bug & Routine Desk",
    previewBadge: "Active Triage",
    previewRows: [
      { label: "Routine Conflict", value: "Fast Fix", dotColor: "#f59e0b" },
      { label: "UI / Layout Glitch", value: "Tracked", dotColor: "#3b82f6" },
      { label: "Direct Image Crop", value: "Supported", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Direct to Maintainers",
    previewFooterRight: "DIUSync QA",
  },
  cgpa: {
    id: "cgpa",
    category: "GPA CALCULATOR",
    headlinePrefix: "DIU CGPA & SGPA",
    headlineHighlight: "calculator.",
    description:
      "Calculate your semester SGPA and cumulative CGPA using Daffodil International University's official 4.00 grading scale.",
    path: "/cgpa",
    accent: "#22c55e",
    secondaryAccent: "#06b6d4",
    pills: [
      { label: "Official DIU Scale", color: "#22c55e" },
      { label: "Retake Support", color: "#06b6d4" },
      { label: "Course Preset", color: "#3b82f6" },
    ],
    previewTitle: "Grade Summary",
    previewBadge: "4.00 Scale",
    previewRows: [
      { label: "80%+ (A+) Grade Point", value: "4.00 GPA", dotColor: "#22c55e" },
      { label: "75–79% (A) Grade Point", value: "3.75 GPA", dotColor: "#06b6d4" },
      { label: "Credit-Weighted Avg", value: "Instant", dotColor: "#3b82f6" },
    ],
    previewFooterLeft: "SGPA + Cumulative CGPA",
    previewFooterRight: "DIU Standard",
  },
  contact: {
    id: "contact",
    category: "CONTACT & SUPPORT",
    headlinePrefix: "Get in touch with the",
    headlineHighlight: "team.",
    description:
      "Reach DIU Sync maintainers for department support, CR partnerships, routine corrections, or collaboration inquiries.",
    path: "/contact",
    accent: "#3b82f6",
    secondaryAccent: "#22c55e",
    pills: [
      { label: "Direct Inbox", color: "#3b82f6" },
      { label: "Telegram & Mail", color: "#06b6d4" },
      { label: "Fast Response", color: "#22c55e" },
    ],
    previewTitle: "Support Channels",
    previewBadge: "< 1hr Reply",
    previewRows: [
      { label: "General Inquiries", value: "Direct Form", dotColor: "#3b82f6" },
      { label: "CR & Dept Partnership", value: "Priority", dotColor: "#22c55e" },
      { label: "Screenshot Evidence", value: "Supported", dotColor: "#eab308" },
    ],
    previewFooterLeft: "Community Support Desk",
    previewFooterRight: "24/7 Inbox",
  },
  contributor: {
    id: "contributor",
    category: "HALL OF FAME",
    headlinePrefix: "Meet our campus",
    headlineHighlight: "contributors.",
    description:
      "Student developers, routine coordinators, note sharers, and QA volunteers building DIU Sync across every department.",
    path: "/contributor",
    accent: "#14b8a6",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Core Maintainers", color: "#14b8a6" },
      { label: "Dept Coordinators", color: "#3b82f6" },
      { label: "Apply to Join", color: "#eab308" },
    ],
    previewTitle: "Contributor Wall",
    previewBadge: "All Depts",
    previewRows: [
      { label: "Routine & Info Team", value: "Verified", dotColor: "#14b8a6" },
      { label: "UI/UX & Frontend", value: "Builders", dotColor: "#3b82f6" },
      { label: "Campus Ambassadors", value: "Recruiting", dotColor: "#eab308" },
    ],
    previewFooterLeft: "Recognized Contributors",
    previewFooterRight: "Open Roles",
  },
  cookies: {
    id: "cookies",
    category: "LEGAL & PRIVACY",
    headlinePrefix: "Transparent cookie",
    headlineHighlight: "policy.",
    description:
      "See exactly how DIU Sync uses lightweight browser storage for your routine preferences, dark theme, and offline PWA cache.",
    path: "/cookies",
    accent: "#64748b",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Local Preferences", color: "#3b82f6" },
      { label: "PWA Offline Cache", color: "#14b8a6" },
      { label: "No Ad Selling", color: "#22c55e" },
    ],
    previewTitle: "Storage Audit",
    previewBadge: "Transparent",
    previewRows: [
      { label: "Essential Session Keys", value: "Auth Only", dotColor: "#3b82f6" },
      { label: "Batch & Section Prefs", value: "Local Device", dotColor: "#22c55e" },
      { label: "Third-Party Selling", value: "Zero", dotColor: "#14b8a6" },
    ],
    previewFooterLeft: "Privacy-First Storage",
    previewFooterRight: "Clear Control",
  },
  "cr-info": {
    id: "cr-info",
    category: "CR DIRECTORY",
    headlinePrefix: "Verified DIU class",
    headlineHighlight: "CR contacts.",
    description:
      "Browse official Class Representatives (CRs) by department, batch, and section to quickly reach section leads across campus.",
    path: "/cr-info",
    accent: "#ec4899",
    secondaryAccent: "#8b5cf6",
    pills: [
      { label: "Batch & Section", color: "#ec4899" },
      { label: "Verified CRs", color: "#22c55e" },
      { label: "Instant Filter", color: "#3b82f6" },
    ],
    previewTitle: "CR Directory",
    previewBadge: "Verified",
    previewRows: [
      { label: "Filter by Department", value: "All Depts", dotColor: "#ec4899" },
      { label: "Batch & Section Match", value: "Instant", dotColor: "#8b5cf6" },
      { label: "Section Representative", value: "Contactable", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "DIU Class Representatives",
    previewFooterRight: "Updated Roster",
  },
  crs: {
    id: "crs",
    category: "CR PORTAL",
    headlinePrefix: "Class Representative",
    headlineHighlight: "verification.",
    description:
      "Apply for verified CR access on DIU Sync to publish section notices, update routine changes, and coordinate exam schedules.",
    path: "/crs",
    accent: "#8b5cf6",
    secondaryAccent: "#ec4899",
    pills: [
      { label: "CR Verification", color: "#8b5cf6" },
      { label: "Section Notices", color: "#ec4899" },
      { label: "Schedule Sync", color: "#22c55e" },
    ],
    previewTitle: "CR Workspace",
    previewBadge: "Official Access",
    previewRows: [
      { label: "Section Announcements", value: "Broadcast", dotColor: "#8b5cf6" },
      { label: "Verified CR Badge", value: "Issued", dotColor: "#22c55e" },
      { label: "Instant Schedule Edits", value: "Enabled", dotColor: "#ec4899" },
    ],
    previewFooterLeft: "For Elected DIU CRs",
    previewFooterRight: "Fast Review",
  },
  "custom-routine": {
    id: "custom-routine",
    category: "TIMETABLE STUDIO",
    headlinePrefix: "Build your own custom",
    headlineHighlight: "routine.",
    description:
      "Mix courses across batches and sections, detect time clashes automatically, and export a clean weekly DIU schedule.",
    path: "/custom-routine",
    accent: "#06b6d4",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Multi-Section Mix", color: "#06b6d4" },
      { label: "Clash Detection", color: "#f59e0b" },
      { label: "PNG / Share Export", color: "#22c55e" },
    ],
    previewTitle: "Schedule Builder",
    previewBadge: "Zero Clashes",
    previewRows: [
      { label: "Mix Retake & Regular", value: "Supported", dotColor: "#06b6d4" },
      { label: "Live Slot Conflict Check", value: "Automatic", dotColor: "#f59e0b" },
      { label: "Custom Save & Export", value: "1-Click", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Personalized Weekly View",
    previewFooterRight: "Saved Locally",
  },
  dmca: {
    id: "dmca",
    category: "COPYRIGHT POLICY",
    headlinePrefix: "DMCA & intellectual",
    headlineHighlight: "property.",
    description:
      "Review copyright compliance guidelines and submit verified takedown requests for user-contributed study materials.",
    path: "/dmca",
    accent: "#94a3b8",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Rights Protection", color: "#94a3b8" },
      { label: "Fast Removal", color: "#3b82f6" },
      { label: "Fair Education Use", color: "#22c55e" },
    ],
    previewTitle: "Compliance Desk",
    previewBadge: "DMCA Safe",
    previewRows: [
      { label: "Verified Notice Review", value: "24–48 hrs", dotColor: "#94a3b8" },
      { label: "Material Attribution", value: "Enforced", dotColor: "#3b82f6" },
      { label: "Counter-Notice Flow", value: "Supported", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "DIU Sync Legal Center",
    previewFooterRight: "Compliance",
  },
  "empty-rooms": {
    id: "empty-rooms",
    category: "CAMPUS UTILITY",
    headlinePrefix: "Find free DIU campus",
    headlineHighlight: "classrooms.",
    description:
      "Search vacant classrooms and labs across DIU buildings by day and time slot—perfect for group study or makeup classes.",
    path: "/empty-rooms",
    accent: "#14b8a6",
    secondaryAccent: "#22c55e",
    pills: [
      { label: "Real-Time Slots", color: "#14b8a6" },
      { label: "Building Filters", color: "#3b82f6" },
      { label: "Theory & Labs", color: "#eab308" },
    ],
    previewTitle: "Room Availability",
    previewBadge: "Live Scan",
    previewRows: [
      { label: "AB-04 & KT Rooms", value: "Free Now", dotColor: "#14b8a6" },
      { label: "Time-Slot Filtering", value: "Exact Match", dotColor: "#3b82f6" },
      { label: "Daily Vacancy Map", value: "All Shifts", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Campus Room Finder",
    previewFooterRight: "Zero Walking",
  },
  exams: {
    id: "exams",
    category: "EXAM SCHEDULE",
    headlinePrefix: "Midterm & final exam",
    headlineHighlight: "routines.",
    description:
      "Look up official DIU exam dates, shift timings, batch slots, and room allocations across every department in seconds.",
    path: "/exams",
    accent: "#f97316",
    secondaryAccent: "#eab308",
    pills: [
      { label: "Midterm & Final", color: "#f97316" },
      { label: "Shift & Slot Info", color: "#eab308" },
      { label: "Room Allocation", color: "#3b82f6" },
    ],
    previewTitle: "Examination Schedule",
    previewBadge: "Live Sync",
    previewRows: [
      { label: "Slot A / B / C Timings", value: "Official", dotColor: "#f97316" },
      { label: "Department & Batch", value: "Filtered", dotColor: "#eab308" },
      { label: "Countdown & Dates", value: "Synced", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "All DIU Departments",
    previewFooterRight: "Exam Ready",
  },
  faculty: {
    id: "faculty",
    category: "FACULTY DIRECTORY",
    headlinePrefix: "DIU faculty profiles &",
    headlineHighlight: "schedules.",
    description:
      "Search teachers by initial, name, or department to inspect weekly routines, office contacts, and counseling hours.",
    path: "/faculty",
    accent: "#6366f1",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Initial Search", color: "#6366f1" },
      { label: "Counseling Hours", color: "#22c55e" },
      { label: "Live Timetable", color: "#38bdf8" },
    ],
    previewTitle: "Faculty Finder",
    previewBadge: "All Depts",
    previewRows: [
      { label: "Teacher Initial Lookup", value: "Instant", dotColor: "#6366f1" },
      { label: "Weekly Free Slots", value: "Visible", dotColor: "#22c55e" },
      { label: "Email & Office Room", value: "Verified", dotColor: "#38bdf8" },
    ],
    previewFooterLeft: "Direct Teacher Schedules",
    previewFooterRight: "DIU Faculty",
  },
  "faculty-login": {
    id: "faculty-login",
    category: "FACULTY PORTAL",
    headlinePrefix: "Sign in to faculty",
    headlineHighlight: "dashboard.",
    description:
      "Dedicated DIU Sync portal for teachers to manage profile details, weekly counseling hours, and department routine feedback.",
    path: "/faculty/login",
    accent: "#4f46e5",
    secondaryAccent: "#0ea5e9",
    pills: [
      { label: "Secure Auth", color: "#4f46e5" },
      { label: "Counseling Setup", color: "#22c55e" },
      { label: "Profile Controls", color: "#0ea5e9" },
    ],
    previewTitle: "Faculty Access",
    previewBadge: "Verified Only",
    previewRows: [
      { label: "Faculty Portal Login", value: "Protected", dotColor: "#4f46e5" },
      { label: "Schedule Overview", value: "Real-Time", dotColor: "#0ea5e9" },
      { label: "Office Hour Editor", value: "Synced", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "For DIU Faculty Members",
    previewFooterRight: "DIUSync Auth",
  },
  feedback: {
    id: "feedback",
    category: "COMMUNITY VOICE",
    headlinePrefix: "Support, reviews &",
    headlineHighlight: "feedback.",
    description:
      "Read verified student reviews, vote on feature suggestions, and reach DIU Sync maintainers with ideas that shape campus tools.",
    path: "/feedback",
    accent: "#22c55e",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Student Reviews", color: "#22c55e" },
      { label: "Feature Requests", color: "#3b82f6" },
      { label: "< 1hr Support", color: "#eab308" },
    ],
    previewTitle: "Feedback Wall",
    previewBadge: "5.0 Rated",
    previewRows: [
      { label: "Student Satisfaction", value: "99% Positive", dotColor: "#22c55e" },
      { label: "Verified Campus Voices", value: "Active Wall", dotColor: "#3b82f6" },
      { label: "Feature Roadmap Input", value: "Open", dotColor: "#eab308" },
    ],
    previewFooterLeft: "Built With DIU Students",
    previewFooterRight: "Leave Review",
  },
  handnotes: {
    id: "handnotes",
    category: "STUDY ARCHIVE",
    headlinePrefix: "DIU hand notes &",
    headlineHighlight: "study PDFs.",
    description:
      "Browse clean handwritten lecture notes, lab sheets, and exam prep PDFs shared by DIU toppers with built-in audio revision.",
    path: "/handnotes",
    accent: "#3b82f6",
    secondaryAccent: "#8b5cf6",
    pills: [
      { label: "Instant PDF Reader", color: "#3b82f6" },
      { label: "5-Min Audio Recap", color: "#8b5cf6" },
      { label: "All Departments", color: "#22c55e" },
    ],
    previewTitle: "Hand Notes Library",
    previewBadge: "Verified PDFs",
    previewRows: [
      { label: "Course Code Search", value: "All Subjects", dotColor: "#3b82f6" },
      { label: "Audio Study Mode", value: "Commute Ready", dotColor: "#8b5cf6" },
      { label: "High-Res Preview", value: "0ms Cache", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Student-Shared Archive",
    previewFooterRight: "Free Access",
  },
  menu: {
    id: "menu",
    category: "NAVIGATION HUB",
    headlinePrefix: "Every DIU tool in one",
    headlineHighlight: "menu.",
    description:
      "Launch class routines, exam schedules, CGPA calculators, empty rooms, CR contacts, and study tools from one fast directory.",
    path: "/menu",
    accent: "#0ea5e9",
    secondaryAccent: "#14b8a6",
    pills: [
      { label: "Academic Tools", color: "#0ea5e9" },
      { label: "Study Archives", color: "#22c55e" },
      { label: "Campus Services", color: "#eab308" },
    ],
    previewTitle: "All Services",
    previewBadge: "25+ Tools",
    previewRows: [
      { label: "Class, Exam & Matching", value: "Schedule", dotColor: "#0ea5e9" },
      { label: "CGPA, Cover & Attendance", value: "Utilities", dotColor: "#22c55e" },
      { label: "Transport, Blood & CRs", value: "Campus", dotColor: "#eab308" },
    ],
    previewFooterLeft: "Quick Tool Launcher",
    previewFooterRight: "Install PWA",
  },
  "my-routine": {
    id: "my-routine",
    category: "PERSONAL SCHEDULE",
    headlinePrefix: "Your daily DIU class",
    headlineHighlight: "routine.",
    description:
      "View today's upcoming lectures, room locations, next class countdown, and instructor details tailored to your batch & section.",
    path: "/my-routine",
    accent: "#3b82f6",
    secondaryAccent: "#22c55e",
    pills: [
      { label: "Today Focus View", color: "#3b82f6" },
      { label: "Room & Teacher", color: "#14b8a6" },
      { label: "Offline Ready", color: "#22c55e" },
    ],
    previewTitle: "Today's Timetable",
    previewBadge: "Live Countdown",
    previewRows: [
      { label: "Next Lecture Alert", value: "Room + Time", dotColor: "#3b82f6" },
      { label: "Section Auto-Filter", value: "Synced", dotColor: "#22c55e" },
      { label: "Weekly Overview", value: "Sat – Thu", dotColor: "#14b8a6" },
    ],
    previewFooterLeft: "Personalized Student Sync",
    previewFooterRight: "One Tap",
  },
  notes: {
    id: "notes",
    category: "STUDY WORKSPACE",
    headlinePrefix: "Personal notes & study",
    headlineHighlight: "pad.",
    description:
      "Draft, organize, and keep quick course memos, exam checklists, and lecture highlights synced safely across your study sessions.",
    path: "/notes",
    accent: "#eab308",
    secondaryAccent: "#f97316",
    pills: [
      { label: "Rich Study Pad", color: "#eab308" },
      { label: "Course Tagging", color: "#3b82f6" },
      { label: "Instant Search", color: "#22c55e" },
    ],
    previewTitle: "Personal Study Pad",
    previewBadge: "Auto Saved",
    previewRows: [
      { label: "Lecture Summaries", value: "Organized", dotColor: "#eab308" },
      { label: "Exam Checklists", value: "Interactive", dotColor: "#22c55e" },
      { label: "Cloud + Local Sync", value: "Protected", dotColor: "#3b82f6" },
    ],
    previewFooterLeft: "Student Workspace",
    previewFooterRight: "Zero Clutter",
  },
  privacy: {
    id: "privacy",
    category: "PRIVACY POLICY",
    headlinePrefix: "Privacy by design,",
    headlineHighlight: "always.",
    description:
      "No forced logins for routines, zero sale of student data, and local-first schedule storage built to respect DIU student privacy.",
    path: "/privacy",
    accent: "#14b8a6",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "No Account Needed", color: "#14b8a6" },
      { label: "Zero Data Sale", color: "#22c55e" },
      { label: "Local First", color: "#3b82f6" },
    ],
    previewTitle: "Privacy Commitments",
    previewBadge: "Verified Policy",
    previewRows: [
      { label: "Public Routine Browsing", value: "Anonymous", dotColor: "#14b8a6" },
      { label: "Personal Data Brokerage", value: "Never", dotColor: "#22c55e" },
      { label: "User Controls & Deletion", value: "Full Rights", dotColor: "#3b82f6" },
    ],
    previewFooterLeft: "DIU Sync Legal Center",
    previewFooterRight: "Student First",
  },
  profile: {
    id: "profile",
    category: "STUDENT PROFILE",
    headlinePrefix: "Customize your DIU",
    headlineHighlight: "profile.",
    description:
      "Set your default department, batch, section, notification preferences, and theme settings for seamless one-tap academic access.",
    path: "/profile",
    accent: "#6366f1",
    secondaryAccent: "#14b8a6",
    pills: [
      { label: "Batch & Section", color: "#6366f1" },
      { label: "Push Alerts", color: "#22c55e" },
      { label: "Avatar & Theme", color: "#38bdf8" },
    ],
    previewTitle: "Account Preferences",
    previewBadge: "Synced",
    previewRows: [
      { label: "Default Batch Preset", value: "One-Tap Load", dotColor: "#6366f1" },
      { label: "Class Reminder Alerts", value: "Configurable", dotColor: "#22c55e" },
      { label: "Saved Custom Avatar", value: "Cloud Synced", dotColor: "#38bdf8" },
    ],
    previewFooterLeft: "Personalized Settings",
    previewFooterRight: "Quick Setup",
  },
  promotion: {
    id: "promotion",
    category: "CAMPUS PARTNERSHIPS",
    headlinePrefix: "Reach thousands of DIU",
    headlineHighlight: "students.",
    description:
      "Launch high-visibility student club promotions, hackathon banners, and campus brand campaigns right inside DIU Sync.",
    path: "/promotion",
    accent: "#f59e0b",
    secondaryAccent: "#ec4899",
    pills: [
      { label: "Campus Banners", color: "#f59e0b" },
      { label: "DIU Clubs Welcome", color: "#ec4899" },
      { label: "Targeted Reach", color: "#22c55e" },
    ],
    previewTitle: "Campus Placements",
    previewBadge: "High Impact",
    previewRows: [
      { label: "Home & Routine Slots", value: "Native Banner", dotColor: "#f59e0b" },
      { label: "Student Club Events", value: "Special Rates", dotColor: "#ec4899" },
      { label: "Campaign Analytics", value: "Tracked", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "DIU Student Reach",
    previewFooterRight: "Book Campaign",
  },
  questionbank: {
    id: "questionbank",
    category: "EXAM ARCHIVE",
    headlinePrefix: "2,700+ past DIU exam",
    headlineHighlight: "papers.",
    description:
      "Search and download past midterm, final, and quiz question papers across 14 DIU departments with fast built-in PDF viewing.",
    path: "/questionbank",
    accent: "#3b82f6",
    secondaryAccent: "#eab308",
    pills: [
      { label: "2,700+ Papers", color: "#3b82f6" },
      { label: "Midterm & Final", color: "#eab308" },
      { label: "Free PDF Access", color: "#22c55e" },
    ],
    previewTitle: "Question Archive",
    previewBadge: "14 Depts",
    previewRows: [
      { label: "Course & Semester", value: "Instant Search", dotColor: "#3b82f6" },
      { label: "Midterm + Final Sets", value: "Archived", dotColor: "#eab308" },
      { label: "Mobile PDF Viewer", value: "Free Export", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "DIU Question Bank",
    previewFooterRight: "Prep Smarter",
  },
  questions: {
    id: "questions",
    category: "STUDY ARCHIVE",
    headlinePrefix: "Question bank & study",
    headlineHighlight: "papers.",
    description:
      "Explore curated past exam papers, midterms, finals, and handwritten lecture materials for all DIU courses.",
    path: "/questions",
    accent: "#38bdf8",
    secondaryAccent: "#3b82f6",
    pills: [
      { label: "Past Exam Papers", color: "#38bdf8" },
      { label: "Course Filtering", color: "#22c55e" },
      { label: "Fast Previews", color: "#eab308" },
    ],
    previewTitle: "Question Explorer",
    previewBadge: "Free Library",
    previewRows: [
      { label: "Mid & Final Question Sets", value: "Sorted", dotColor: "#38bdf8" },
      { label: "Related Hand Notes", value: "Linked", dotColor: "#22c55e" },
      { label: "Multi-Dept Coverage", value: "14 Depts", dotColor: "#eab308" },
    ],
    previewFooterLeft: "All Exam Archives",
    previewFooterRight: "DIU Sync",
  },
  "registered-courses": {
    id: "registered-courses",
    category: "COURSE PLANNER",
    headlinePrefix: "Combine all registered",
    headlineHighlight: "courses.",
    description:
      "Merge regular, retake, and cross-section enrolled courses into one unified clash-free timetable for your semester.",
    path: "/registered-courses",
    accent: "#10b981",
    secondaryAccent: "#0ea5e9",
    pills: [
      { label: "Multi-Batch Merge", color: "#10b981" },
      { label: "Overlap Warning", color: "#f59e0b" },
      { label: "Live Room View", color: "#0ea5e9" },
    ],
    previewTitle: "Course Combiner",
    previewBadge: "Semester Sync",
    previewRows: [
      { label: "Pick Course + Section", value: "Multi-Select", dotColor: "#10b981" },
      { label: "Clash Detection", value: "Real-Time", dotColor: "#f59e0b" },
      { label: "Combined Schedule", value: "Auto Built", dotColor: "#0ea5e9" },
    ],
    previewFooterLeft: "Regular + Retake Sync",
    previewFooterRight: "Zero Conflicts",
  },
  routine: {
    id: "routine",
    category: "CLASS TIMETABLE",
    headlinePrefix: "Live DIU class routines",
    headlineHighlight: "synced.",
    description:
      "Search and view real-time class schedules, room numbers, lab slots, and course teachers across all 14 DIU departments.",
    path: "/routine",
    accent: "#3b82f6",
    secondaryAccent: "#14b8a6",
    pills: [
      { label: "14 Departments", color: "#3b82f6" },
      { label: "Lab & Theory Slots", color: "#14b8a6" },
      { label: "Room & Initials", color: "#22c55e" },
    ],
    previewTitle: "Weekly Schedule",
    previewBadge: "Live v-Sync",
    previewRows: [
      { label: "Batch & Section Filter", value: "Instant", dotColor: "#3b82f6" },
      { label: "Room & Teacher Code", value: "Clickable", dotColor: "#14b8a6" },
      { label: "PNG / PDF Download", value: "1-Click", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "All Batches & Sections",
    previewFooterRight: "Updated Weekly",
  },
  "routine-my": {
    id: "routine-my",
    category: "MY TIMETABLE",
    headlinePrefix: "Personalized weekly",
    headlineHighlight: "routine.",
    description:
      "Access your pinned section classes, live next-class alerts, teacher links, and daily room details in one focused timetable.",
    path: "/routine/my-routine",
    accent: "#2563eb",
    secondaryAccent: "#22c55e",
    pills: [
      { label: "Next Class Timer", color: "#2563eb" },
      { label: "Quick Day Switch", color: "#22c55e" },
      { label: "Room Shortcuts", color: "#06b6d4" },
    ],
    previewTitle: "Pinned Schedule",
    previewBadge: "Synced",
    previewRows: [
      { label: "Today's Lectures", value: "Highlighted", dotColor: "#2563eb" },
      { label: "Ongoing Class Status", value: "Live", dotColor: "#22c55e" },
      { label: "Offline Cache", value: "Enabled", dotColor: "#06b6d4" },
    ],
    previewFooterLeft: "Tailored For Your Section",
    previewFooterRight: "DIUSync",
  },
  "routine-matcher": {
    id: "routine-matcher",
    category: "SCHEDULE MATCHER",
    headlinePrefix: "Match free slots with",
    headlineHighlight: "friends.",
    description:
      "Compare multiple DIU section routines side by side to instantly discover common free hours for hangouts, study, or club meets.",
    path: "/routine-matcher",
    accent: "#ec4899",
    secondaryAccent: "#8b5cf6",
    pills: [
      { label: "Compare Sections", color: "#ec4899" },
      { label: "Common Free Gaps", color: "#22c55e" },
      { label: "Team & Friends", color: "#8b5cf6" },
    ],
    previewTitle: "Overlap Analyzer",
    previewBadge: "Free Slots",
    previewRows: [
      { label: "2–5 Batch / Sections", value: "Side by Side", dotColor: "#ec4899" },
      { label: "Common Free Windows", value: "Highlighted", dotColor: "#22c55e" },
      { label: "Study Group Planner", value: "Instant", dotColor: "#8b5cf6" },
    ],
    previewFooterLeft: "Campus Hangout Finder",
    previewFooterRight: "Zero Guessing",
  },
  terms: {
    id: "terms",
    category: "TERMS OF SERVICE",
    headlinePrefix: "Clear terms, fair",
    headlineHighlight: "guidelines.",
    description:
      "Understand acceptable community usage, schedule data disclaimers, and contributor standards on DIU Sync.",
    path: "/terms",
    accent: "#64748b",
    secondaryAccent: "#0ea5e9",
    pills: [
      { label: "Fair Student Use", color: "#0ea5e9" },
      { label: "Open Access", color: "#22c55e" },
      { label: "Plain Language", color: "#94a3b8" },
    ],
    previewTitle: "Service Terms",
    previewBadge: "Plain English",
    previewRows: [
      { label: "Free Academic Access", value: "Guaranteed", dotColor: "#22c55e" },
      { label: "Respectful Conduct", value: "Required", dotColor: "#0ea5e9" },
      { label: "Independent Platform", value: "DIU Community", dotColor: "#94a3b8" },
    ],
    previewFooterLeft: "DIU Sync Legal Center",
    previewFooterRight: "Terms",
  },
  transport: {
    id: "transport",
    category: "CAMPUS TRANSPORT",
    headlinePrefix: "DIU shuttle & bus",
    headlineHighlight: "schedules.",
    description:
      "Check departure timings, pickup routes, and return shuttle schedules connecting Dhaka city stops with DIU Smart City.",
    path: "/transport",
    accent: "#eab308",
    secondaryAccent: "#22c55e",
    pills: [
      { label: "Dhaka Bus Routes", color: "#eab308" },
      { label: "Pickup Timings", color: "#3b82f6" },
      { label: "Ashulia Campus", color: "#22c55e" },
    ],
    previewTitle: "Route Departures",
    previewBadge: "Live Timings",
    previewRows: [
      { label: "Dhanmondi / Mirpur", value: "To DIU Campus", dotColor: "#eab308" },
      { label: "Uttara / Narayanganj", value: "Stop Lookup", dotColor: "#3b82f6" },
      { label: "Return Shuttle Slots", value: "Updated", dotColor: "#22c55e" },
    ],
    previewFooterLeft: "Daffodil Smart City Bus",
    previewFooterRight: "Route Finder",
  },
};

export function buildDynamicOgUrl(params: {
  page: string;
  title: string;
  highlight?: string;
  description?: string;
  badge?: string;
  path?: string;
  accent?: string;
}): string {
  const sp = new URLSearchParams();
  sp.set("page", params.page);
  sp.set("title", params.title);
  if (params.highlight) sp.set("highlight", params.highlight);
  if (params.description) sp.set("description", params.description);
  if (params.badge) sp.set("badge", params.badge);
  if (params.path) sp.set("path", params.path);
  if (params.accent) sp.set("accent", params.accent);
  return `https://diusync.com/api/og?${sp.toString()}`;
}

export function resolveDynamicOgConfig(input: {
  page?: string | null;
  title?: string | null;
  highlight?: string | null;
  description?: string | null;
  badge?: string | null;
  path?: string | null;
  accent?: string | null;
}): OgBannerConfig {
  const pageKey = (input.page || "routine").trim().toLowerCase();

  const dynamicFallbacks: Record<string, OgBannerConfig> = {
    "contributor-form": {
      id: "contributor-form",
      category: "RECRUITMENT FORM",
      headlinePrefix: "Join DIU Sync",
      headlineHighlight: "team.",
      description:
        "Submit your contributor or campus role application with verified email confirmation on DIU Sync.",
      path: input.path || "/contributor",
      accent: "#14b8a6",
      secondaryAccent: "#3b82f6",
      pills: [
        { label: "Email OTP Verified", color: "#14b8a6" },
        { label: "All DIU Departments", color: "#3b82f6" },
        { label: "Open Roles", color: "#eab308" },
      ],
      previewTitle: "Application Intake",
      previewBadge: "Open Now",
      previewRows: [
        { label: "Role Selection", value: "All Depts", dotColor: "#14b8a6" },
        { label: "Email Verification", value: "6-Char OTP", dotColor: "#22c55e" },
        { label: "Maintainer Review", value: "Fast Track", dotColor: "#3b82f6" },
      ],
      previewFooterLeft: "DIU Sync Contributors",
      previewFooterRight: "Apply Online",
    },
    "faculty-profile": {
      ...OG_PAGE_CONFIGS.faculty,
      id: "faculty-profile",
      category: "FACULTY PROFILE",
      previewTitle: "Instructor Schedule",
      previewBadge: "Verified Profile",
    },
    "teacher-routine": {
      ...OG_PAGE_CONFIGS.faculty,
      id: "teacher-routine",
      category: "TEACHER ROUTINE",
      previewTitle: "Weekly Teaching Load",
      previewBadge: "Live Sync",
    },
    "routine-batch": {
      ...OG_PAGE_CONFIGS.routine,
      id: "routine-batch",
      category: "BATCH TIMETABLE",
      previewTitle: "Section Routine",
      previewBadge: "Live Schedule",
    },
    "exams-batch": {
      ...OG_PAGE_CONFIGS.exams,
      id: "exams-batch",
      category: "EXAM SCHEDULE",
      previewTitle: "Batch Exam Plan",
      previewBadge: "Verified Dates",
    },
    "handnote-detail": {
      ...OG_PAGE_CONFIGS.handnotes,
      id: "handnote-detail",
      category: "LECTURE NOTE PDF",
      previewTitle: "Study Material",
      previewBadge: "PDF + Audio",
    },
    "question-detail": {
      ...OG_PAGE_CONFIGS.questionbank,
      id: "question-detail",
      category: "EXAM PAPER PDF",
      previewTitle: "Past Paper Preview",
      previewBadge: "Free Download",
    },
  };

  const base =
    OG_PAGE_CONFIGS[pageKey] ||
    dynamicFallbacks[pageKey] ||
    OG_PAGE_CONFIGS.routine;

  const cleanTitle = (input.title || "").trim().slice(0, 56);
  const cleanHighlight = (input.highlight || "").trim().slice(0, 22);
  const cleanDescription = (input.description || "").trim().slice(0, 175);
  const cleanBadge = (input.badge || "").trim().slice(0, 28);
  const cleanPath = (input.path || "").trim().slice(0, 48);
  const cleanAccent =
    input.accent && /^#[0-9a-fA-F]{6}$/.test(input.accent.trim())
      ? input.accent.trim()
      : base.accent;

  if (!cleanTitle) {
    return {
      ...base,
      category: cleanBadge || base.category,
      path: cleanPath || base.path,
      accent: cleanAccent,
      description: cleanDescription || base.description,
    };
  }

  let headlinePrefix = cleanTitle;
  let headlineHighlight = cleanHighlight;

  if (!headlineHighlight) {
    const words = cleanTitle.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      headlineHighlight = words[words.length - 1];
      headlinePrefix = words.slice(0, -1).join(" ");
    } else {
      headlinePrefix = cleanTitle;
      headlineHighlight = "DIU Sync";
    }
  }

  return {
    ...base,
    category: cleanBadge || base.category,
    headlinePrefix,
    headlineHighlight,
    description: cleanDescription || base.description,
    path: cleanPath || base.path,
    accent: cleanAccent,
  };
}

export function createOgBannerResponse(config: OgBannerConfig): ImageResponse {
  const iconBase64 = getLogoBase64();
  const crestBase64 = getDiuCrestBase64();
  const accent = config.accent || "#3b82f6";
  const secondary = config.secondaryAccent || "#14b8a6";

  const combinedTitleLen =
    config.headlinePrefix.length +
    config.headlineHighlight.length +
    (config.headlineSuffix?.length || 0);
  const titleFontSize =
    combinedTitleLen > 42 ? 38 : combinedTitleLen > 32 ? 44 : combinedTitleLen > 22 ? 48 : 54;
  const prefixWords = config.headlinePrefix.split(/\s+/).filter(Boolean);
  const suffixWords = (config.headlineSuffix || "").split(/\s+/).filter(Boolean);

  return new ImageResponse(
    (
      <div
        style={{
          width: `${OG_WIDTH}px`,
          height: `${OG_HEIGHT}px`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#080a0f",
          backgroundImage: `radial-gradient(circle at 86% 18%, ${accent}2b 0%, transparent 48%), radial-gradient(circle at 12% 88%, ${secondary}1e 0%, transparent 45%)`,
          padding: "44px 56px 38px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Subtle dot matrix background matching diusync.com home OG */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage:
              "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
            opacity: 0.45,
          }}
        />

        {/* Top signature accent hairline */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "4px",
            background: `linear-gradient(90deg, ${accent}, ${secondary})`,
          }}
        />

        {/* Header Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {iconBase64 ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  backgroundColor: "#111622",
                  border: "1px solid rgba(255,255,255,0.12)",
                  overflow: "hidden",
                }}
              >
                <img
                  src={iconBase64}
                  alt="DIU Sync"
                  style={{ width: "34px", height: "34px", objectFit: "contain" }}
                />
              </div>
            ) : null}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 800,
                  color: "#f8fafc",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.1,
                }}
              >
                DIU Sync
              </span>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#94a3b8",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  marginTop: "2px",
                }}
              >
                DAFFODIL INTERNATIONAL UNIVERSITY
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: `${accent}18`,
              border: `1px solid ${accent}50`,
            }}
          >
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "999px",
                backgroundColor: accent,
              }}
            />
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#f1f5f9",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              {config.category}
            </span>
          </div>
        </div>

        {/* Center Split Section */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "40px",
            position: "relative",
          }}
        >
          {/* Left Hero Typography */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "650px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: "14px",
                rowGap: "10px",
                fontSize: `${titleFontSize}px`,
                fontWeight: 800,
                color: "#ffffff",
                letterSpacing: "-0.035em",
                lineHeight: 1.12,
              }}
            >
              {prefixWords.map((word, idx) => (
                <span key={`pw-${idx}`}>{word}</span>
              ))}
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "#f4f4f5",
                  color: "#09090b",
                  padding: "4px 18px 8px",
                  borderRadius: "14px",
                  transform: "rotate(-1.2deg)",
                  lineHeight: 1.05,
                }}
              >
                {config.headlineHighlight}
              </span>
              {suffixWords.map((word, idx) => (
                <span key={`sw-${idx}`}>{word}</span>
              ))}
            </div>

            <div
              style={{
                marginTop: "22px",
                fontSize: "20px",
                fontWeight: 400,
                color: "#94a3b8",
                lineHeight: 1.45,
                maxWidth: "610px",
              }}
            >
              {config.description}
            </div>
          </div>

          {/* Right Branded Info Preview Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "400px",
              backgroundColor: "#10141d",
              border: "1px solid rgba(255, 255, 255, 0.11)",
              borderRadius: "20px",
              padding: "22px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Card top color bar */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "3px",
                background: `linear-gradient(90deg, ${accent}, ${secondary})`,
              }}
            />

            {/* Card Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "999px",
                    backgroundColor: accent,
                  }}
                />
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#f8fafc",
                  }}
                >
                  {config.previewTitle}
                </span>
              </div>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#e2e8f0",
                  backgroundColor: `${accent}24`,
                  border: `1px solid ${accent}45`,
                  padding: "4px 10px",
                  borderRadius: "999px",
                }}
              >
                {config.previewBadge}
              </span>
            </div>

            {/* Card Rows */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {config.previewRows.slice(0, 3).map((row, idx) => (
                <div
                  key={`${row.label}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: "#161b26",
                    border: "1px solid rgba(255, 255, 255, 0.07)",
                    borderRadius: "12px",
                    padding: "11px 14px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "7px",
                        height: "7px",
                        borderRadius: "999px",
                        backgroundColor: row.dotColor || accent,
                      }}
                    />
                    <span
                      style={{
                        fontSize: "14px",
                        fontWeight: 500,
                        color: "#cbd5e1",
                      }}
                    >
                      {row.label}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: "#f8fafc",
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Card Footer */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: "16px",
                paddingTop: "12px",
                borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                {config.previewFooterLeft}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {crestBase64 ? (
                  <img
                    src={crestBase64}
                    alt="DIU"
                    style={{ width: "18px", height: "18px", objectFit: "contain", opacity: 0.9 }}
                  />
                ) : null}
                <span style={{ fontSize: "12px", fontWeight: 700, color: accent }}>
                  {config.previewFooterRight}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "18px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {config.pills.slice(0, 4).map((pill) => (
              <div
                key={pill.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  backgroundColor: "#11141c",
                  border: "1px solid rgba(255, 255, 255, 0.09)",
                  borderRadius: "999px",
                  padding: "7px 14px",
                }}
              >
                <div
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "999px",
                    backgroundColor: pill.color,
                  }}
                />
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: "#e2e8f0",
                  }}
                >
                  {pill.label}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "17px",
              fontWeight: 700,
              color: "#60a5fa",
            }}
          >
            <span>{`diusync.com${config.path === "/" ? "" : config.path}`}</span>
          </div>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
    }
  );
}
