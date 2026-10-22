"use client";

import { useState, useMemo } from "react";
import { Filter, Calendar, GraduationCap, Sparkles, X, ChevronDown, Check } from "lucide-react";
import { Department } from "@/lib/questionbank";

export interface FilterState {
  departmentId: number | null;
  semester: string;
  examType: string;
  level: string;
}

interface AdvancedFilterBarProps {
  departments: Department[];
  filterState: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onReset: () => void;
  totalFilteredCount?: number;
}

export const SEMESTERS = [
  "All",
  "Spring 2024",
  "Fall 2023",
  "Summer 2023",
  "Spring 2023",
  "Fall 2022",
  "Summer 2022",
  "Spring 2022",
  "Fall 2021",
];

export const EXAM_TYPES = ["All", "Midterm", "Final"];

export const COURSE_LEVELS = [
  { label: "All Levels", value: "all" },
  { label: "1st Year (100 Level)", value: "100" },
  { label: "2nd Year (200 Level)", value: "200" },
  { label: "3rd Year (300 Level)", value: "300" },
  { label: "4th Year (400 Level)", value: "400" },
];

export function AdvancedFilterBar({
  departments,
  filterState,
  onFilterChange,
  onReset,
  totalFilteredCount,
}: AdvancedFilterBarProps) {
  const isFiltered =
    filterState.departmentId !== null ||
    filterState.semester !== "All" ||
    filterState.examType !== "All" ||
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
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {totalFilteredCount} matching {totalFilteredCount === 1 ? "course" : "courses"}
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
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Department
          </label>
          <div className="relative">
            <select
              value={filterState.departmentId ?? "all"}
              onChange={(e) => {
                const val = e.target.value === "all" ? null : parseInt(e.target.value, 10);
                onFilterChange({ ...filterState, departmentId: val });
              }}
              className="w-full appearance-none rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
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

        {/* 2. Exam Type Filter */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Exam Type
          </label>
          <div className="relative">
            <select
              value={filterState.examType}
              onChange={(e) =>
                onFilterChange({ ...filterState, examType: e.target.value })
              }
              className="w-full appearance-none rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
            >
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "All Exams (Mid & Final)" : `${t} Examination`}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* 3. Semester Filter */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Semester
          </label>
          <div className="relative">
            <select
              value={filterState.semester}
              onChange={(e) =>
                onFilterChange({ ...filterState, semester: e.target.value })
              }
              className="w-full appearance-none rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s === "All" ? "All Semesters" : s}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* 4. Batch / Year Level Filter */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Year / Level
          </label>
          <div className="relative">
            <select
              value={filterState.level}
              onChange={(e) =>
                onFilterChange({ ...filterState, level: e.target.value })
              }
              className="w-full appearance-none rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-shadow"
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
