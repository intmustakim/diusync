export interface RubricCriterion {
  id: string;
  label: string;
  maxMark: number;
}

export interface OfficialCoverPageTemplate {
  id: string;
  title: string;
  shortTitle: string;
  badge: string;
  category: "Theory" | "Lab" | "Custom";
  rubricHeader: string;
  totalMarks: number;
  criteria: RubricCriterion[];
  description: string;
  recommendedFor: string;
}

/**
 * 4 Official DIU Required Cover Page Templates extracted from:
 * "DIU All Required Cover pages.docx"
 */
export const OFFICIAL_TEMPLATES: OfficialCoverPageTemplate[] = [
  {
    id: "theory-assignment",
    title: "Theory Assignment Report",
    shortTitle: "Theory Assignment",
    badge: "5 Marks",
    category: "Theory",
    rubricHeader: "Only for the course Teacher",
    totalMarks: 5,
    criteria: [
      { id: "content", label: "Level of Content", maxMark: 1 },
      { id: "development", label: "Development", maxMark: 2 },
      { id: "grammar", label: "Spelling & Grammar", maxMark: 1 },
      { id: "formatting", label: "Organisation and Formatting", maxMark: 1 },
    ],
    description: "Official DIU Theory Course Assignment cover page with 5-mark assessment rubric.",
    recommendedFor: "Theory course assignments, regular homework submissions, and written reports.",
  },
  {
    id: "lab-performance",
    title: "Lab Performance Report",
    shortTitle: "Lab Performance",
    badge: "10 Marks",
    category: "Lab",
    rubricHeader: "Only for course Teacher",
    totalMarks: 10,
    criteria: [
      { id: "understanding", label: "Understanding", maxMark: 3 },
      { id: "analysis", label: "Analysis", maxMark: 4 },
      { id: "implementation", label: "Implementation", maxMark: 8 },
      { id: "report_writing", label: "Report Writing", maxMark: 10 },
    ],
    description: "Official DIU Lab Performance evaluation report with 10-mark assessment scale.",
    recommendedFor: "Weekly lab tasks, coding performance, and continuous laboratory evaluation.",
  },
  {
    id: "lab-report",
    title: "Lab Report",
    shortTitle: "Lab Report",
    badge: "25 Marks",
    category: "Lab",
    rubricHeader: "Only for course Teacher",
    totalMarks: 25,
    criteria: [
      { id: "understanding", label: "Understanding", maxMark: 3 },
      { id: "analysis", label: "Analysis", maxMark: 4 },
      { id: "implementation", label: "Implementation", maxMark: 8 },
      { id: "report_writing", label: "Report Writing", maxMark: 10 },
    ],
    description: "Official DIU Lab Experiment Report cover page with 25-mark evaluation table.",
    recommendedFor: "Midterm/Final lab experiment submissions, project lab reports, and comprehensive write-ups.",
  },
  {
    id: "lab-final",
    title: "Lab Final",
    shortTitle: "Lab Final",
    badge: "40 Marks",
    category: "Lab",
    rubricHeader: "Only for course Teacher",
    totalMarks: 40,
    criteria: [
      { id: "understanding_analysis", label: "Understanding/Analysis", maxMark: 10 },
      { id: "implementation", label: "Implementation", maxMark: 15 },
      { id: "accuracy", label: "Accuracy", maxMark: 10 },
      { id: "efficiency", label: "Task Efficiency", maxMark: 5 },
    ],
    description: "Official DIU Lab Final assessment cover page with comprehensive 40-mark rubric.",
    recommendedFor: "End-of-semester lab final exam submissions, capstone lab defense, and practical finals.",
  },
];

export const OTHER_REPORT_TYPES = [
  "Project Report",
  "Case Study Report",
  "Term Paper",
  "Assignment 01",
  "Assignment 02",
  "Midterm Assignment Report",
  "Final Assignment Report",
  "Custom Report",
];
