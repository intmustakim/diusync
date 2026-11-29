"use client";

import { useMemo, useState, useEffect } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTeachers, useDepartments } from "@/lib/db";
import type { Teacher } from "@/lib/types";
import { PageHeader } from "@/components/faculty/PageHeader";
import { FacultyToolbar } from "@/components/faculty/FacultyToolbar";
import { FacultyGrid } from "@/components/faculty/FacultyGrid";
import { FacultyEmptyState } from "@/components/faculty/FacultyEmptyState";
import { FacultyCardSkeleton } from "@/components/faculty/FacultyCardSkeleton";
import { FacultyDetailModal } from "@/components/faculty/FacultyDetailModal";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import "./faculty.css";

const DEPARTMENT_COLORS: Record<string, string> = {
  swe: "#2563eb",
  cse: "#7c3aed",
  eee: "#d97706",
  bba: "#16a34a",
  eng: "#ec4899",
  english: "#ec4899",
  pharmacy: "#10b981",
  law: "#6366f1",
  civil: "#8b5cf6",
  ce: "#8b5cf6",
  textile: "#14b8a6",
  te: "#14b8a6",
  journalism: "#f43f5e",
  jmc: "#f43f5e",
  arch: "#06b6d4",
  thm: "#f59e0b",
  cis: "#0284c7",
  ds: "#0d9488",
};

export function getDeptColor(dept?: string): string {
  if (!dept) return "#64748b";
  const key = dept.toLowerCase().trim();
  return DEPARTMENT_COLORS[key] || "#64748b";
}

export function getFacultyRankCategory(designation?: string): string {
  if (!designation) return "Other";
  const l = designation.toLowerCase();
  if (l.includes("dean")) return "Dean";
  if (l.includes("head")) return "Head";
  if (l.includes("associate professor")) return "Associate professor";
  if (l.includes("assistant professor")) return "Assistant professor";
  if (l.includes("professor")) return "Professor";
  if (l.includes("lecturer")) return "Lecturer";
  return "Other";
}

const RANK_ORDER = [
  "Dean",
  "Head",
  "Professor",
  "Associate professor",
  "Assistant professor",
  "Lecturer",
  "Other",
];

const INITIAL_PAGE_SIZE = 12;

export default function FacultyPage() {
  const { teachers, loading: teachersLoading } = useTeachers();
  const { loading: deptsLoading } = useDepartments();

  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [selectedRank, setSelectedRank] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [view, setView] = useState<"g" | "l">("g");
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset pagination on search or filter change
  useEffect(() => {
    setVisibleCount(INITIAL_PAGE_SIZE);
  }, [debouncedQuery, selectedDept, selectedRank]);

  // Compute unique department list with counts & colors (SWE gets priority at the top)
  const departmentStats = useMemo(() => {
    const counts: Record<string, number> = {};
    teachers.forEach((t: Teacher) => {
      if (t.department && t.department !== "General") {
        const d = t.department.toUpperCase();
        counts[d] = (counts[d] || 0) + 1;
      }
    });

    return Object.keys(counts)
      .sort((a, b) => {
        // SWE priority first, then CSE, then alphabetical
        if (a === "SWE") return -1;
        if (b === "SWE") return 1;
        if (a === "CSE") return -1;
        if (b === "CSE") return 1;
        return a.localeCompare(b);
      })
      .map((deptCode) => ({
        id: deptCode,
        label: deptCode,
        count: counts[deptCode],
        color: getDeptColor(deptCode),
      }));
  }, [teachers]);

  // Compute unique rank list with counts
  const rankStats = useMemo(() => {
    const counts: Record<string, number> = {};
    teachers.forEach((t: Teacher) => {
      const cat = getFacultyRankCategory(t.designation);
      counts[cat] = (counts[cat] || 0) + 1;
    });

    return RANK_ORDER.filter((r) => (counts[r] || 0) > 0).map((r) => ({
      id: r,
      label: r,
      count: counts[r] || 0,
    }));
  }, [teachers]);

  // Filtered and sorted faculty list (SWE department faculty given higher priority)
  const filteredTeachers = useMemo(() => {
    let list = teachers;

    // 1. Department filter
    if (selectedDept !== "All" && selectedDept !== "") {
      list = list.filter(
        (t: Teacher) => t.department?.toLowerCase() === selectedDept.toLowerCase()
      );
    }

    // 2. Rank filter
    if (selectedRank !== "All" && selectedRank !== "") {
      list = list.filter(
        (t: Teacher) => getFacultyRankCategory(t.designation) === selectedRank
      );
    }

    // 3. Search query filter
    if (debouncedQuery.trim() !== "") {
      const q = debouncedQuery.toLowerCase().trim();
      list = list.filter(
        (t: Teacher) =>
          (t.name && t.name.toLowerCase().includes(q)) ||
          (t.initial && t.initial.toLowerCase().includes(q)) ||
          (t.designation && t.designation.toLowerCase().includes(q)) ||
          (t.department && t.department.toLowerCase().includes(q))
      );
    }

    // 4. Sort: SWE faculty first, then Rank hierarchy, then Name alphabetically
    return [...list].sort((a: Teacher, b: Teacher) => {
      // Priority 1: SWE faculty come first!
      const isSweA = (a.department || "").toLowerCase().trim() === "swe" ? 0 : 1;
      const isSweB = (b.department || "").toLowerCase().trim() === "swe" ? 0 : 1;
      if (isSweA !== isSweB) return isSweA - isSweB;

      // Priority 2: Rank hierarchy (Dean -> Head -> Professor -> Associate -> Assistant -> Lecturer -> Other)
      const rankA = RANK_ORDER.indexOf(getFacultyRankCategory(a.designation));
      const rankB = RANK_ORDER.indexOf(getFacultyRankCategory(b.designation));
      if (rankA !== rankB) return rankA - rankB;

      // Priority 3: Alphabetical by Name
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [teachers, selectedDept, selectedRank, debouncedQuery]);

  const isLoading = useMinLoadingTime(teachersLoading || deptsLoading);

  const handleClearFilters = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    setSelectedDept("All");
    setSelectedRank("All");
    setVisibleCount(INITIAL_PAGE_SIZE);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="faculty-page flex-1 w-full">
        <div className="w">
          {/* Hero Header */}
          <PageHeader />

          {/* Search Bar + View Mode Toggle + 2 Dropdowns (Department & Rank in same row) */}
          <FacultyToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            view={view}
            onViewChange={setView}
            selectedDept={selectedDept}
            onDeptChange={setSelectedDept}
            departments={departmentStats}
            totalFacultyCount={teachers.length}
            selectedRank={selectedRank}
            onRankChange={setSelectedRank}
            ranks={rankStats}
          />

          {/* Directory Content */}
          {isLoading ? (
            <div className="mt-4">
              <p className="fd-ct" aria-live="polite">
                Loading faculty directory…
              </p>
              <div className={`fd-gr ${view === "l" ? "ls" : ""}`}>
                {Array.from({ length: 12 }).map((_, i) => (
                  <FacultyCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4">
              {/* Count Summary */}
              <p className="fd-ct" id="ct" aria-live="polite">
                Showing <b>{filteredTeachers.length}</b> faculty{" "}
                {filteredTeachers.length === 1 ? "member" : "members"}
              </p>

              {/* Cards Grid / List or Empty State */}
              {filteredTeachers.length > 0 ? (
                <FacultyGrid
                  teachers={filteredTeachers}
                  view={view}
                  visibleCount={visibleCount}
                  onLoadMore={() =>
                    setVisibleCount((prev) => prev + INITIAL_PAGE_SIZE)
                  }
                  getDeptColor={getDeptColor}
                  onSelectTeacher={(teacher) => setSelectedTeacher(teacher)}
                />
              ) : (
                <div className="mt-4">
                  <FacultyEmptyState onClear={handleClearFilters} />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Detail Modal / Sheet */}
      <FacultyDetailModal
        teacher={selectedTeacher}
        isOpen={Boolean(selectedTeacher)}
        onClose={() => setSelectedTeacher(null)}
        deptColor={getDeptColor(selectedTeacher?.department)}
      />

      <SiteFooter />
    </div>
  );
}
