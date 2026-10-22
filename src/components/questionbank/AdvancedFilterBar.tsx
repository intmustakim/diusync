"use client";

import { useMemo } from "react";
import { Filter, X, ChevronDown } from "lucide-react";
import { Department, Semester, ExamType } from "@/lib/questionbank";

export interface FilterState {
  departmentId: number | null;
  semesterId: number | null;
  examTypeId: number | null;
  level: string; // "all", "100", "200", "300", "400"
}

interface AdvancedFilterBarProps {
  departments: Department[];
  semesters?: Semester[];
  examTypes?: ExamType[];
  filterState: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
  totalFilteredCount?: number;
}

export const DEFAULT_EXAM_TYPES: ExamType[] = [
  { id: 4, name: "Midterm" },
  { id: 1, name: "Final" },
  { id: 5, name: "Quiz" },
  { id: 3, name: "Lab Midterm" },
  { id: 2, name: "Lab Final" },
];

export const DEFAULT_SEMESTERS: Semester[] = [
  { id: 20, name: "Fall 26" },
  { id: 15, name: "Summer 26" },
  { id: 12, name: "Spring 26" },
  { id: 11, name: "Fall 25" },
  { id: 9, name: "Summer 25" },
  { id: 13, name: "Spring 25" },
  { id: 10, name: "Fall 24" },
  { id: 21, name: "Summer 24" },
  { id: 1, name: "Spring 24" },
  { id: 2, name: "Fall 23" },
  { id: 3, name: "Spring 23" },
  { id: 4, name: "Fall 22" },
  { id: 5, name: "Summer 22" },
  { id: 7, name: "Spring 22" },
];

export const COURSE_LEVELS = [
  { label: "All Levels", value: "all" },
  { label: "1st Year (100 Level)", value: "100" },
  { label: "2nd Year (200 Level)", value: "200" },
  { label: "3rd Year (300 Level)", value: "300" },
  { label: "4th Year (400 Level)", value: "400" },
];

export function AdvancedFilterBar({
  departments,
  semesters = DEFAULT_SEMESTERS,
  examTypes = DEFAULT_EXAM_TYPES,
  filterState,
  onFilterChange,
  onReset,
  totalFilteredCount,
}: AdvancedFilterBarProps) {
  const isFiltered =
    filterState.departmentId !== null ||
    filterState.semesterId !== null ||
    filterState.examTypeId !== null ||
    filterState.level !== "all";

  // SWE is strictly at the very top of the department list
  const sortedDepartments = useMemo(() => {
    return [...departments].sort((a, b) => {
      const isSweA =
        a.shortName.toUpperCase() === "SWE" ||
        a.name.toLowerCase().includes("software engineering");
      const isSweB =
        b.shortName.toUpperCase() === "SWE" ||
        b.name.toLowerCase().includes("software engineering");
      if (isSweA && !isSweB) return -1;
      if (!isSweA && isSweB) return 1;
      return a.shortName.localeCompare(b.shortName);
    });
  }, [departments]);

  const activeSemesters = semesters.length > 0 ? semesters : DEFAULT_SEMESTERS;
  const activeExamTypes = examTypes.length > 0 ? examTypes : DEFAULT_EXAM_TYPES;

  return (
    <div className="w-full rounded-3xl border border-border/80 bg-card/80 backdrop-blur-xl p-4 sm:p-5 shadow-xs mb-8 transition-all">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-border/60">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Filter className="w-4 h-4" />
          </div>
          <span className="text-sm font-black text-foreground tracking-tight">
            Advanced Question Filters
          </span>
          {typeof totalFilteredCount === "number" && (
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {totalFilteredCount} matching {totalFilteredCount === 1 ? "paper" : "papers"} found
            </span>
          )}
        </div>

        {isFiltered && (
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-destructive transition-colors px-2.5 py-1 rounded-lg hover:bg-muted"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3.5">
        {/* 1. Department Filter (SWE is placed first) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Department</span>
            {filterState.departmentId && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </label>
          <div className="relative">
            <select
              value={filterState.departmentId ?? "all"}
              onChange={(e) => {
                const val = e.target.value === "all" ? null : parseInt(e.target.value, 10);
                onFilterChange({ ...filterState, departmentId: val });
              }}
              className={`w-full appearance-none rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                filterState.departmentId
                  ? "border-primary bg-primary/5 text-primary font-bold shadow-xs ring-1 ring-primary/20"
                  : "border-border/80 bg-background text-foreground hover:border-border"
              }`}
            >
              <option value="all">All Departments</option>
              {sortedDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName} - {d.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* 2. Exam Type Filter (Includes Midterm, Final, Quiz, Lab) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Exam Type</span>
            {filterState.examTypeId && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            )}
          </label>
          <div className="relative">
            <select
              value={filterState.examTypeId ?? "all"}
              onChange={(e) => {
                const val = e.target.value === "all" ? null : parseInt(e.target.value, 10);
                onFilterChange({ ...filterState, examTypeId: val });
              }}
              className={`w-full appearance-none rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                filterState.examTypeId
                  ? "border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold shadow-xs ring-1 ring-amber-500/20"
                  : "border-border/80 bg-background text-foreground hover:border-border"
              }`}
            >
              <option value="all">All Exams (Mid, Final, Quiz)</option>
              {activeExamTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* 3. Semester Filter */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Semester</span>
            {filterState.semesterId && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </label>
          <div className="relative">
            <select
              value={filterState.semesterId ?? "all"}
              onChange={(e) => {
                const val = e.target.value === "all" ? null : parseInt(e.target.value, 10);
                onFilterChange({ ...filterState, semesterId: val });
              }}
              className={`w-full appearance-none rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                filterState.semesterId
                  ? "border-primary bg-primary/5 text-primary font-bold shadow-xs ring-1 ring-primary/20"
                  : "border-border/80 bg-background text-foreground hover:border-border"
              }`}
            >
              <option value="all">All Semesters</option>
              {activeSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* 4. Batch / Year Level Filter */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Year / Level</span>
            {filterState.level !== "all" && (
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            )}
          </label>
          <div className="relative">
            <select
              value={filterState.level}
              onChange={(e) =>
                onFilterChange({ ...filterState, level: e.target.value })
              }
              className={`w-full appearance-none rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                filterState.level !== "all"
                  ? "border-primary bg-primary/5 text-primary font-bold shadow-xs ring-1 ring-primary/20"
                  : "border-border/80 bg-background text-foreground hover:border-border"
              }`}
            >
              {COURSE_LEVELS.map((lvl) => (
                <option key={lvl.value} value={lvl.value}>
                  {lvl.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
