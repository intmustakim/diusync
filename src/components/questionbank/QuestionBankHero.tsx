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
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-4 select-none shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span>DIUSync Academic Hub · Past Exam Papers</span>
          </motion.div>

          {/* 2. Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-foreground leading-[1.08]"
          >
            Ace Your Exams with <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-500 to-sky-500">
              DIUSync Q. Bank
            </span>
          </motion.h1>

          {/* 3. Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl font-normal"
          >
            Access <span className="font-semibold text-foreground">{papersCount.toLocaleString()}+ previous exam question papers</span> across {departments.length || 14} departments. Practice past semester midterms, finals, and class tests right on DIUSync.
          </motion.p>

          {/* 4. Search Bar with Dropdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative mt-7 w-full"
            ref={searchContainerRef}
          >
            <div className="relative flex items-center w-full rounded-2xl bg-card border border-border/80 shadow-sm focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all p-1.5">
              <Search className="w-5 h-5 text-muted-foreground ml-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsFocused(true)}
                placeholder={`Search ${courseCount} courses (e.g. Mathematics, Algorithm, OOP)`}
                className="w-full bg-transparent px-3 py-2 text-sm sm:text-base font-medium text-foreground placeholder:text-muted-foreground/70 outline-none"
              />

              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground mr-1"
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
                className="px-5 sm:px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold shadow-xs transition-transform active:scale-95 shrink-0"
              >
                Search
              </button>
            </div>

            {/* Dropdown Results */}
            <AnimatePresence>
              {isFocused && searchQuery.trim() && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute left-0 right-0 top-full mt-2 z-50 bg-card/95 backdrop-blur-xl border border-border/80 rounded-2xl shadow-xl overflow-hidden max-h-80 overflow-y-auto"
                >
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
                          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-primary/10 text-left transition-colors group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {course.departmentShortName || "DIU"}
                            </div>
                            <div className="truncate">
                              <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                {course.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {course.departmentName || course.departmentShortName}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {course.publishedCount} papers
                            </span>
                            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      No courses found matching "{searchQuery}"
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 5. Department Filter Pills */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 flex flex-wrap items-center gap-2 select-none"
          >
            {/* All Departments Toggle */}
            <button
              onClick={() => onSelectDepartment(null)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                selectedDepartmentId === null
                  ? "bg-foreground text-background shadow-xs"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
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
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-card border-border/70 text-foreground/80 hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <span className="font-bold">{dept.shortName}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full font-medium ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-muted text-muted-foreground"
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
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                {showMoreDepts ? "Less" : `+${morePills.length} more`}
              </button>
            )}

            {/* Extended Pills */}
            <AnimatePresence>
              {showMoreDepts && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="w-full flex flex-wrap items-center gap-2 pt-2"
                >
                  {morePills.map((dept) => {
                    const isSelected = selectedDepartmentId === dept.id;
                    return (
                      <button
                        key={dept.id}
                        onClick={() => onSelectDepartment(isSelected ? null : dept.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card border-border/70 text-foreground/80 hover:border-primary/40"
                        }`}
                      >
                        <span className="font-bold">{dept.shortName}</span>
                        <span className="text-[11px] px-1.5 rounded-full bg-muted text-muted-foreground font-medium">
                          {dept.publishedCount.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Right Column: Academic Stats Glass Deck */}
        <div className="w-full lg:w-auto flex justify-center lg:justify-end shrink-0 pt-2 lg:pt-0">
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
