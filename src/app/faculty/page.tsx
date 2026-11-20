"use client";

import { useMemo, useState, useEffect } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTeachers, useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import type { Teacher } from "@/lib/types";
import { PageHeader } from "@/components/faculty/PageHeader";
import { FacultyToolbar } from "@/components/faculty/FacultyToolbar";
import { FacultyGrid } from "@/components/faculty/FacultyGrid";
import { FacultyEmptyState } from "@/components/faculty/FacultyEmptyState";
import { FacultyCardSkeleton } from "@/components/faculty/FacultyCardSkeleton";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import "./faculty.css";

function getDesignationRank(designation?: string): number {
  if (!designation) return 100;
  const d = designation.toLowerCase();
  if (d.includes("associate dean")) return 2;
  if (d.includes("dean")) return 1;
  if (d.includes("professor & head")) return 3;
  if (d.includes("professor & director")) return 4;
  if (d.includes("associate professor")) return 6;
  if (d.includes("assistant professor")) return 7;
  if (d.includes("professor")) return 5;
  if (d.includes("senior lecturer")) return 8;
  if (d.includes("lecturer")) return 9;
  return 50;
}

export default function FacultyPage() {
  const { teachers, loading: teachersLoading } = useTeachers();
  const { departments, loading: deptsLoading } = useDepartments();
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(24);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset pagination count on search or department change
  useEffect(() => {
    setVisibleCount(24);
  }, [debouncedQuery, selectedDept]);

  // Unique departments from teachers for the select
  const availableDepts = useMemo(() => {
    const deptSet = new Set<string>();
    teachers.forEach((t: Teacher) => {
      if (t.department && t.department !== "General") deptSet.add(t.department);
    });

    return Array.from(deptSet)
      .sort()
      .map((deptId) => {
        const found = departments.find((d) => d.id === deptId || d.shortName === deptId);
        return {
          id: deptId,
          label: found ? formatDeptName(found) : deptId,
        };
      });
  }, [teachers, departments]);

  const filteredTeachers = useMemo(() => {
    let list = teachers;
    if (selectedDept !== "All") {
      list = teachers.filter((t: Teacher) => t.department === selectedDept);
    }

    if (debouncedQuery.trim() !== "") {
      const q = debouncedQuery.toLowerCase().trim();
      list = list.filter(
        (t: Teacher) =>
          (t.name && t.name.toLowerCase().includes(q)) ||
          (t.initial && t.initial.toLowerCase().includes(q)) ||
          (t.designation && t.designation.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a: Teacher, b: Teacher) => {
      const rankA = getDesignationRank(a.designation);
      const rankB = getDesignationRank(b.designation);
      if (rankA !== rankB) return rankA - rankB;
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [teachers, selectedDept, debouncedQuery]);

  const isLoading = useMinLoadingTime(teachersLoading || deptsLoading);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="faculty-page flex-1 w-full">
        <div className="w">
          <PageHeader />

          <FacultyToolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedDept={selectedDept}
            onDeptChange={setSelectedDept}
            availableDepts={availableDepts}
          />

          {isLoading ? (
            <div>
              <p className="cnt" aria-live="polite">Loading faculty directory…</p>
              <div className="fgd">
                {Array.from({ length: 12 }).map((_, i) => (
                  <FacultyCardSkeleton key={i} />
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p className="cnt" aria-live="polite">
                Showing {filteredTeachers.length} faculty {filteredTeachers.length === 1 ? "member" : "members"}
              </p>

              {filteredTeachers.length > 0 ? (
                <FacultyGrid
                  teachers={filteredTeachers}
                  visibleCount={visibleCount}
                  onLoadMore={() => setVisibleCount((prev) => prev + 24)}
                />
              ) : (
                <div className="fgd">
                  <FacultyEmptyState
                    onClear={() => {
                      setSearchQuery("");
                      setSelectedDept("All");
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
        <div style={{ height: "72px" }} />
      </main>

      <SiteFooter />
    </div>
  );
}
