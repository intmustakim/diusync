export interface RubricCriterion {
  id: string;
  label: string;
  maxMark: number;
}

export interface ReportOption {
  id: string;
  title: string;
  shortTitle: string;
  badge: string;
  category: "Theory" | "Lab" | "Academic" | "Custom";
  isOfficialDocx: boolean;
  rubricHeader: string;
  totalMarks: number;
  criteria: RubricCriterion[];
  description: string;
}

/**
 * 4 Official Required Cover Page Templates from "DIU All Required Cover pages.docx"
 */
export const OFFICIAL_TEMPLATES: ReportOption[] = [
  {
    id: "theory-assignment",
    title: "Theory Assignment Report",
    shortTitle: "Theory Assignment",
    badge: "5 Marks",
    category: "Theory",
    isOfficialDocx: true,
    rubricHeader: "Only for the course Teacher",
    totalMarks: 5,
    criteria: [
      { id: "content", label: "Level of Content", maxMark: 1 },
      { id: "development", label: "Development", maxMark: 2 },
      { id: "grammar", label: "Spelling & Grammar", maxMark: 1 },
      { id: "formatting", label: "Organisation and Formatting", maxMark: 1 },
    ],
    description: "Official DIU Theory Course Assignment cover page with 5-mark assessment rubric.",
  },
  {
    id: "lab-performance",
    title: "Lab Performance Report",
    shortTitle: "Lab Performance",
    badge: "10 Marks",
    category: "Lab",
    isOfficialDocx: true,
    rubricHeader: "Only for course Teacher",
    totalMarks: 10,
    criteria: [
      { id: "understanding", label: "Understanding", maxMark: 3 },
      { id: "analysis", label: "Analysis", maxMark: 4 },
      { id: "implementation", label: "Implementation", maxMark: 8 },
      { id: "report_writing", label: "Report Writing", maxMark: 10 },
    ],
    description: "Official DIU Lab Performance evaluation report with 10-mark assessment scale.",
  },
  {
    id: "lab-report",
    title: "Lab Report",
    shortTitle: "Lab Report",
    badge: "25 Marks",
    category: "Lab",
    isOfficialDocx: true,
    rubricHeader: "Only for course Teacher",
    totalMarks: 25,
    criteria: [
      { id: "understanding", label: "Understanding", maxMark: 3 },
      { id: "analysis", label: "Analysis", maxMark: 4 },
      { id: "implementation", label: "Implementation", maxMark: 8 },
      { id: "report_writing", label: "Report Writing", maxMark: 10 },
    ],
    description: "Official DIU Lab Experiment Report cover page with 25-mark evaluation table.",
  },
  {
    id: "lab-final",
    title: "Lab Final",
    shortTitle: "Lab Final",
    badge: "40 Marks",
    category: "Lab",
    isOfficialDocx: true,
    rubricHeader: "Only for course Teacher",
    totalMarks: 40,
    criteria: [
      { id: "understanding_analysis", label: "Understanding/Analysis", maxMark: 10 },
      { id: "implementation", label: "Implementation", maxMark: 15 },
      { id: "accuracy", label: "Accuracy", maxMark: 10 },
      { id: "efficiency", label: "Task Efficiency", maxMark: 5 },
    ],
    description: "Official DIU Lab Final assessment cover page with comprehensive 40-mark rubric.",
  },
];

/**
 * All dropdown report choices including Academic, Project & Assignment reports
 */
export const ALL_REPORT_OPTIONS: ReportOption[] = [
  ...OFFICIAL_TEMPLATES,
  {
    id: "lab-assignment",
    title: "Lab Assignment Report",
    shortTitle: "Lab Assignment",
    badge: "10 Marks",
    category: "Lab",
    isOfficialDocx: false,
    rubricHeader: "Only for course Teacher",
    totalMarks: 10,
    criteria: [
      { id: "understanding", label: "Understanding", maxMark: 3 },
      { id: "analysis", label: "Analysis", maxMark: 3 },
      { id: "implementation", label: "Implementation", maxMark: 4 },
    ],
    description: "Lab course assignment report with coding & evaluation criteria.",
  },
  {
    id: "project-report",
    title: "Project Report",
    shortTitle: "Project",
    badge: "25 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Evaluation Committee",
    totalMarks: 25,
    criteria: [
      { id: "proposal", label: "Project Proposal & Scope", maxMark: 5 },
      { id: "design", label: "Architecture & Design", maxMark: 5 },
      { id: "implementation", label: "Implementation & Demo", maxMark: 10 },
      { id: "documentation", label: "Report Documentation", maxMark: 5 },
    ],
    description: "Semester project or software development project report.",
  },
  {
    id: "case-study",
    title: "Case Study Report",
    shortTitle: "Case Study",
    badge: "15 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Only for the course Teacher",
    totalMarks: 15,
    criteria: [
      { id: "problem", label: "Problem Identification", maxMark: 5 },
      { id: "analysis", label: "Critical Analysis", maxMark: 5 },
      { id: "solutions", label: "Findings & Solutions", maxMark: 5 },
    ],
    description: "Business, management, or technical case study report.",
  },
  {
    id: "term-paper",
    title: "Term Paper",
    shortTitle: "Term Paper",
    badge: "20 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Course Instructor",
    totalMarks: 20,
    criteria: [
      { id: "literature", label: "Literature Review", maxMark: 5 },
      { id: "methodology", label: "Methodology", maxMark: 5 },
      { id: "analysis", label: "Data Analysis", maxMark: 5 },
      { id: "conclusion", label: "Discussion & Conclusion", maxMark: 5 },
    ],
    description: "Research-oriented academic term paper.",
  },
  {
    id: "assignment-01",
    title: "Assignment 01",
    shortTitle: "Assignment 01",
    badge: "5 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Only for the course Teacher",
    totalMarks: 5,
    criteria: [
      { id: "content", label: "Content Quality", maxMark: 2 },
      { id: "accuracy", label: "Accuracy", maxMark: 2 },
      { id: "presentation", label: "Presentation", maxMark: 1 },
    ],
    description: "First regular assignment of the semester.",
  },
  {
    id: "assignment-02",
    title: "Assignment 02",
    shortTitle: "Assignment 02",
    badge: "5 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Only for the course Teacher",
    totalMarks: 5,
    criteria: [
      { id: "content", label: "Content Quality", maxMark: 2 },
      { id: "accuracy", label: "Accuracy", maxMark: 2 },
      { id: "presentation", label: "Presentation", maxMark: 1 },
    ],
    description: "Second regular assignment of the semester.",
  },
  {
    id: "midterm-report",
    title: "Midterm Assignment Report",
    shortTitle: "Midterm Report",
    badge: "10 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Course Teacher Evaluation",
    totalMarks: 10,
    criteria: [
      { id: "understanding", label: "Conceptual Understanding", maxMark: 4 },
      { id: "solution", label: "Problem Solving", maxMark: 4 },
      { id: "formatting", label: "Formatting & Timeliness", maxMark: 2 },
    ],
    description: "Midterm exam replacement assignment report.",
  },
  {
    id: "final-report",
    title: "Final Assignment Report",
    shortTitle: "Final Report",
    badge: "15 Marks",
    category: "Academic",
    isOfficialDocx: false,
    rubricHeader: "Course Teacher Evaluation",
    totalMarks: 15,
    criteria: [
      { id: "depth", label: "Depth of Analysis", maxMark: 5 },
      { id: "implementation", label: "Execution & Solution", maxMark: 6 },
      { id: "presentation", label: "Report & Formatting", maxMark: 4 },
    ],
    description: "Final exam comprehensive assignment report.",
  },
];
