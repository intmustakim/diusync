"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { QuestionBankHero } from "@/components/questionbank/QuestionBankHero";
import { MostViewedSection } from "@/components/questionbank/MostViewedSection";
import { RecentlyAddedSection } from "@/components/questionbank/RecentlyAddedSection";
import { RecentlyViewedSection } from "@/components/questionbank/RecentlyViewedSection";
import { AdvancedFilterBar, FilterState } from "@/components/questionbank/AdvancedFilterBar";
import { CourseExamModal } from "@/components/questionbank/CourseExamModal";
import { 
  Department, Course, QuestionSummary, QuestionBankHomeData 
} from "@/lib/questionbank";
import { Loader2, ArrowRight, BookOpen, Layers, Sparkles, Filter, X } from "lucide-react";

export default function QuestionBankPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [homeData, setHomeData] = useState<QuestionBankHomeData | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [activeCourseModal, setActiveCourseModal] = useState<Course | null>(null);

  // Advanced Filter state
  const [filters, setFilters] = useState<FilterState>({
    departmentId: null,
    semester: "All",
    examType: "All",
    level: "all",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/questionbank").then((r) => r.json()),
      fetch("/api/questionbank/courses").then((r) => r.json()),
    ])
      .then(([home, courses]) => {
        setHomeData(home);
        if (Array.isArray(courses)) setAllCourses(courses);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load questionbank data:", err);
        setLoading(false);
      });
  }, []);

  const handleSelectQuestion = (q: QuestionSummary) => {
    router.push(`/questionbank/${q.id}`);
  };

  const handleSelectCourse = (c: Course) => {
    setActiveCourseModal(c);
  };

  const handleHeroSelectDepartment = (deptId: number | null) => {
    setFilters((prev) => ({
      ...prev,
      departmentId: deptId,
    }));
  };

  // Filter courses based on department and course level (100, 200, 300, 400)
  const filteredCourses = useMemo(() => {
    return allCourses.filter((c) => {
      // 1. Department Filter
      if (filters.departmentId !== null && c.departmentId !== filters.departmentId) {
        return false;
      }

      // 2. Level Filter (e.g., 100 level for 1st Year)
      if (filters.level !== "all") {
        const targetPrefix = filters.level.charAt(0); // '1', '2', '3', '4'
        const match = c.name.match(/\b([1-4]\d{2})\b/);
        if (match) {
          if (!match[1].startsWith(targetPrefix)) return false;
        } else {
          // If level is specified but course has no code match, omit
          return false;
        }
      }

      return true;
    });
  }, [allCourses, filters.departmentId, filters.level]);

  const isFilterActive =
    filters.departmentId !== null ||
    filters.semester !== "All" ||
    filters.examType !== "All" ||
    filters.level !== "all";

  const selectedDeptObj = homeData?.departments.find(
    (d) => d.id === filters.departmentId
  );

  return (
    <div className="min-h-screen bg-background font-sans antialiased text-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 sm:pb-24">
        {/* 1. Hero Section */}
        <QuestionBankHero
          papersCount={homeData?.papers || 2730}
          courseCount={homeData?.courseTotal || 293}
          departments={homeData?.departments || []}
          allCourses={allCourses}
          selectedDepartmentId={filters.departmentId}
          onSelectDepartment={handleHeroSelectDepartment}
          onSelectCourse={handleSelectCourse}
        />

        {/* 2. Advanced Filter Bar (Department, Semester, Exam Type, Level) */}
        {!loading && (
          <AdvancedFilterBar
            departments={homeData?.departments || []}
            filterState={filters}
            onFilterChange={setFilters}
            onReset={() =>
              setFilters({
                departmentId: null,
                semester: "All",
                examType: "All",
                level: "all",
              })
            }
            totalFilteredCount={isFilterActive ? filteredCourses.length : undefined}
          />
        )}

        {/* 3. Recently Viewed Question Papers (Feature 7: History saved from localStorage) */}
        {!loading && (
          <RecentlyViewedSection
            onSelectQuestion={(id) => router.push(`/questionbank/${id}`)}
          />
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-semibold">Loading question bank...</p>
          </div>
        )}

        {/* 4. Filtered Course Catalog View (When any filter is active) */}
        {!loading && isFilterActive && (
          <section className="pt-2 pb-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-2xl font-black text-foreground tracking-tight flex items-center gap-2">
                  <span>Filtered Course Papers</span>
                  <span className="text-sm font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                    {filteredCourses.length} {filteredCourses.length === 1 ? "course" : "courses"}
                  </span>
                </h2>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                  {selectedDeptObj && (
                    <span className="font-bold text-foreground bg-muted px-2 py-0.5 rounded-md">
                      Dept: {selectedDeptObj.name}
                    </span>
                  )}
                  {filters.examType !== "All" && (
                    <span className="font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                      Exam: {filters.examType}
                    </span>
                  )}
                  {filters.semester !== "All" && (
                    <span className="font-bold text-foreground bg-muted px-2 py-0.5 rounded-md">
                      Semester: {filters.semester}
                    </span>
                  )}
                  {filters.level !== "all" && (
                    <span className="font-bold text-foreground bg-muted px-2 py-0.5 rounded-md">
                      Level: {filters.level}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() =>
                  setFilters({
                    departmentId: null,
                    semester: "All",
                    examType: "All",
                    level: "all",
                  })
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-border/80 hover:bg-muted text-foreground transition-colors"
              >
                Clear all filters
              </button>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center gap-2">
                <BookOpen className="w-8 h-8 text-muted-foreground" />
                <h3 className="font-bold text-foreground text-base">No matching courses found</h3>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Try adjusting or resetting your filters to view more courses and examination papers.
                </p>
                <button
                  onClick={() =>
                    setFilters({
                      departmentId: null,
                      semester: "All",
                      examType: "All",
                      level: "all",
                    })
                  }
                  className="mt-3 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredCourses.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSelectCourse(c)}
                    className="p-4 rounded-2xl border border-border/70 bg-card hover:bg-muted/40 transition-all text-left flex items-center justify-between group shadow-xs hover:shadow-md hover:border-primary/40"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                        {c.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span className="font-semibold text-primary">
                          {c.publishedCount} {c.publishedCount === 1 ? "paper" : "papers"}
                        </span>
                        {c.departmentShortName && (
                          <>
                            <span>·</span>
                            <span>{c.departmentShortName}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 5. Default Sections (When no filters are applied) */}
        {!loading && !isFilterActive && (
          <>
            {/* Most Viewed Today Section */}
            <MostViewedSection
              questions={homeData?.popularQuestions || []}
              onSelectQuestion={handleSelectQuestion}
            />

            {/* Recently Added Section */}
            <RecentlyAddedSection
              questions={homeData?.newestQuestions || []}
              onSelectQuestion={handleSelectQuestion}
            />
          </>
        )}
      </div>

      {/* Course Exams Modal */}
      <CourseExamModal
        course={activeCourseModal}
        onClose={() => setActiveCourseModal(null)}
        onSelectQuestion={handleSelectQuestion}
        initialExamType={filters.examType !== "All" ? filters.examType : "All"}
        initialSemester={filters.semester !== "All" ? filters.semester : "All"}
      />
    </div>
  );
}
