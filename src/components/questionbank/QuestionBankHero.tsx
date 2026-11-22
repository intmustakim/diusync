"use client";

import { useState, useRef, useEffect } from "react";
import { Search, Sparkles, ChevronRight, X, BookOpen, Layers, GraduationCap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AcademicStatsDeck } from "./AcademicStatsDeck";
import { Department, Course } from "@/lib/questionbank";

interface QuestionBankHeroProps {
  papersCount?: number;
  courseCount?: number;
  departments: Department[];
  allCourses: Course[];
  selectedDepartmentId: number | null;
  onSelectDepartment: (id: number | null) => void;
  onSelectCourse: (course: Course) => void;
}

export function QuestionBankHero({
  papersCount = 2730,
  courseCount = 293,
  departments,
  allCourses,
  selectedDepartmentId,
  onSelectDepartment,
  onSelectCourse,
}: QuestionBankHeroProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close search dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredCourses = searchQuery.trim()
    ? allCourses
        .filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.departmentShortName?.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .slice(0, 8)
    : [];

  const topDeptShortNames = ["SWE", "CSE", "EEE", "CIS", "AS", "GEB"];
  const displayDepartments = departments.length > 0
    ? [...departments].sort((a, b) => {
        const isSweA = a.shortName.toUpperCase() === "SWE" || a.name.toLowerCase().includes("software engineering");
        const isSweB = b.shortName.toUpperCase() === "SWE" || b.name.toLowerCase().includes("software engineering");
        if (isSweA && !isSweB) return -1;
        if (!isSweA && isSweB) return 1;

        const aIndex = topDeptShortNames.indexOf(a.shortName);
        const bIndex = topDeptShortNames.indexOf(b.shortName);
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
        return b.publishedCount - a.publishedCount;
      })
    : [];

  const mainPills = displayDepartments.slice(0, 6);
  const morePills = displayDepartments.slice(6);
  const [showMoreDepts, setShowMoreDepts] = useState(false);

  return (
    <div className="w-full relative overflow-visible pt-4 pb-8 sm:py-10">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 lg:gap-12">
        {/* Left Column: Heading, Subtitle, Search, Department Pills */}
        <div className="flex-1 max-w-2xl">
          {/* 1. DIUSync Branding Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-xs font-semibold text-[var(--fg)] shadow-xs mb-3">
            <Sparkles className="h-3.5 w-3.5 text-[var(--fg)]" />
            <span>Academic Hub · Past Exam Papers</span>
          </div>

          {/* 2. Headline */}
          <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[var(--fg)] leading-[1.08]">
            Ace Your Exams with <br />
            <span>DIUSync Question Bank</span>
          </h1>

          {/* 3. Subtitle */}
          <p className="mt-4 text-sm sm:text-base text-[var(--muted)] leading-relaxed max-w-xl font-normal">
            Access <span className="font-semibold text-[var(--fg)]">{papersCount.toLocaleString()}+ previous exam question papers</span> across {departments.length || 14} departments. Practice past semester midterms, finals, and class tests right on DIUSync.
          </p>

          {/* 4. Search Bar with Dropdown */}
          <div className="relative mt-7 w-full" ref={searchContainerRef}>
            <div className="relative flex items-center w-full h-[52px] sm:h-[58px] rounded-[16px] sm:rounded-[18px] bg-[var(--sub)] border-2 border-transparent px-3 sm:px-4 focus-within:border-[var(--fg)] transition-colors">
              <Search className="w-[18px] h-[18px] text-[var(--mut)] shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsFocused(true)}
                placeholder={`Search ${courseCount} courses (e.g. Mathematics, Algorithm, OOP)`}
                className="w-full bg-transparent py-2 text-sm sm:text-base font-medium text-[var(--fg)] placeholder:text-[var(--mut)] outline-none"
              />

              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="p-1 rounded-full hover:bg-[var(--card-hover)] text-[var(--mut)] mr-2 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={() => {
                  if (filteredCourses.length > 0) {
                    onSelectCourse(filteredCourses[0]);
                    setIsFocused(false);
                  }
                }}
                className="h-[38px] sm:h-[42px] px-4 sm:px-6 rounded-[12px] bg-primary hover:opacity-90 text-primary-foreground text-sm font-semibold transition-opacity shrink-0 ml-1"
              >
                Search
              </button>
            </div>

            {/* Dropdown Results */}
            <AnimatePresence>
              {isFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-[var(--card)] border border-[var(--border)] rounded-[12px] shadow-lg overflow-hidden max-h-80 overflow-y-auto">
                  {filteredCourses.length > 0 ? (
                    <div className="p-2 space-y-1">
                      {filteredCourses.map((course) => (
                        <button
                          key={course.id}
                          onClick={() => {
                            onSelectCourse(course);
                            setIsFocused(false);
                            setSearchQuery("");
                          }}
                          className="w-full flex items-center justify-between p-2.5 rounded-[8px] hover:bg-[var(--card-hover)] text-left transition-colors group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-[6px] bg-[var(--card-hover)] border border-[var(--border)] text-[var(--fg)] flex items-center justify-center font-bold text-xs shrink-0">
                              {course.departmentShortName || "DIU"}
                            </div>
                            <div className="truncate">
                              <p className="text-xs sm:text-sm font-semibold text-[var(--fg)] truncate">
                                {course.name}
                              </p>
                              <p className="text-[11px] text-[var(--muted)]">
                                {course.departmentName || course.departmentShortName}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--card-hover)] border border-[var(--border)] text-[var(--muted)]">
                              {course.publishedCount} papers
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-[var(--muted)]" />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-[var(--muted)]">
                      No courses found matching "{searchQuery}"
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* 5. Department Filter Pills */}
          <div className="mt-6 flex flex-wrap items-center gap-1.5 select-none">
            {/* All Departments Toggle */}
            <button
              onClick={() => onSelectDepartment(null)}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                selectedDepartmentId === null
                  ? "bg-primary text-primary-foreground border-transparent"
                  : "bg-[var(--card)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span>All Departments</span>
            </button>

            {/* Main Pills (SWE, CSE, EEE, CIS, AS, GEB) */}
            {mainPills.map((dept) => {
              const isSelected = selectedDepartmentId === dept.id;
              return (
                <button
                  key={dept.id}
                  onClick={() => onSelectDepartment(isSelected ? null : dept.id)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-transparent"
                      : "bg-[var(--card)] border-[var(--border)] text-[var(--fg)] hover:border-[var(--fg)]"
                  }`}
                >
                  <span className="font-bold">{dept.shortName}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                      isSelected
                        ? "bg-[var(--bg)] text-[var(--fg)]"
                        : "bg-[var(--card-hover)] text-[var(--muted)] border border-[var(--border)]"
                    }`}
                  >
                    {dept.publishedCount.toLocaleString()}
                  </span>
                </button>
              );
            })}

            {/* Expand / Collapse More Departments */}
            {morePills.length > 0 && (
              <button
                onClick={() => setShowMoreDepts(!showMoreDepts)}
                className="px-3 py-1.5 rounded-[8px] text-xs font-semibold border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
              >
                {showMoreDepts ? "Less" : `+${morePills.length} more`}
              </button>
            )}

            {/* Extended Pills */}
            {showMoreDepts && (
              <div className="w-full flex flex-wrap items-center gap-1.5 pt-1.5">
                {morePills.map((dept) => {
                  const isSelected = selectedDepartmentId === dept.id;
                  return (
                    <button
                      key={dept.id}
                      onClick={() => onSelectDepartment(isSelected ? null : dept.id)}
                      className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-transparent"
                          : "bg-[var(--card)] border-[var(--border)] text-[var(--fg)] hover:border-[var(--fg)]"
                      }`}
                    >
                      <span className="font-bold">{dept.shortName}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--card-hover)] text-[var(--muted)] border border-[var(--border)] font-medium">
                        {dept.publishedCount.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Academic Stats Glass Deck (Hidden on mobile devices) */}
        <div className="hidden lg:flex lg:w-auto justify-end shrink-0">
          <AcademicStatsDeck
            papersCount={papersCount}
            coursesCount={courseCount}
            departmentsCount={departments.length}
          />
        </div>
      </div>
    </div>
  );
}
