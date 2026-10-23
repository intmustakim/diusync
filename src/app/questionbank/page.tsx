"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { QuestionBankHero } from "@/components/questionbank/QuestionBankHero";
import { MostViewedSection } from "@/components/questionbank/MostViewedSection";
import { RecentlyAddedSection } from "@/components/questionbank/RecentlyAddedSection";
import { RecentlyViewedSection } from "@/components/questionbank/RecentlyViewedSection";
import { 
  AdvancedFilterBar, 
  FilterState, 
  DEFAULT_EXAM_TYPES, 
  DEFAULT_SEMESTERS 
} from "@/components/questionbank/AdvancedFilterBar";
import { CourseExamModal } from "@/components/questionbank/CourseExamModal";
import { 
  Department, Course, QuestionSummary, QuestionBankHomeData 
} from "@/lib/questionbank";
import { 
  Loader2, ArrowRight, BookOpen, Layers, Sparkles, Filter, X, 
  Calendar, Eye, FileText, GraduationCap, CheckCircle2, ShieldCheck, 
  HelpCircle, Award, Lightbulb, Clock, Download
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

export default function QuestionBankPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [homeData, setHomeData] = useState<QuestionBankHomeData | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [activeCourseModal, setActiveCourseModal] = useState<Course | null>(null);

  // Advanced Filter state
  const [filters, setFilters] = useState<FilterState>({
    departmentId: null,
    semesterId: null,
    examTypeId: null,
    level: "all",
  });

  // State for dynamically filtered questions from API
  const [filteredQuestions, setFilteredQuestions] = useState<QuestionSummary[]>([]);
  const [filteredTotal, setFilteredTotal] = useState<number>(0);
  const [filterLoading, setFilterLoading] = useState(false);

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

  const isFilterActive =
    filters.departmentId !== null ||
    filters.semesterId !== null ||
    filters.examTypeId !== null ||
    filters.level !== "all";

  // When any filter changes, query the API dynamically
  useEffect(() => {
    if (!isFilterActive) {
      setFilteredQuestions([]);
      setFilteredTotal(0);
      return;
    }

    setFilterLoading(true);
    const query = new URLSearchParams();
    if (filters.departmentId) query.set("departmentId", String(filters.departmentId));
    if (filters.examTypeId) query.set("examTypeId", String(filters.examTypeId));
    if (filters.semesterId) query.set("semesterId", String(filters.semesterId));
    query.set("page", "1");
    query.set("pageSize", "40");

    fetch(`/api/questionbank/questions?${query.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        let items: QuestionSummary[] = data.items || [];
        // Apply level filter client-side if specified
        if (filters.level !== "all") {
          const targetPrefix = filters.level.charAt(0);
          items = items.filter((q) => {
            const match = q.course?.name?.match(/\b([1-4]\d{2})\b/);
            return match ? match[1].startsWith(targetPrefix) : true;
          });
        }
        setFilteredQuestions(items);
        setFilteredTotal(data.total || items.length);
        setFilterLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching filtered questions:", err);
        setFilterLoading(false);
      });
  }, [filters.departmentId, filters.examTypeId, filters.semesterId, filters.level, isFilterActive]);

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

  // Filter courses based on department
  const departmentCourses = useMemo(() => {
    if (!filters.departmentId) return [];
    return allCourses.filter((c) => c.departmentId === filters.departmentId);
  }, [allCourses, filters.departmentId]);

  const selectedDeptObj = (homeData?.departments || []).find(
    (d) => d.id === filters.departmentId
  );
  const selectedExamObj = (homeData?.examTypes || DEFAULT_EXAM_TYPES).find(
    (t) => t.id === filters.examTypeId
  );
  const selectedSemesterObj = (homeData?.semesters || DEFAULT_SEMESTERS).find(
    (s) => s.id === filters.semesterId
  );

  return (
    <div className="min-h-screen bg-background font-sans antialiased text-foreground relative selection:bg-primary/20 selection:text-primary overflow-x-hidden">
      {/* Decorative ambient background gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[400px] bg-gradient-to-b from-primary/5 via-sky-500/5 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-24 -left-48 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-48 -right-48 w-96 h-96 bg-sky-500/5 rounded-full blur-3xl pointer-events-none -z-10" />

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

        {/* 2. Advanced Filter Bar (Department with SWE on top, Exam Type with Quiz, Semester, Level) */}
        {!loading && (
          <AdvancedFilterBar
            departments={homeData?.departments || []}
            semesters={homeData?.semesters || DEFAULT_SEMESTERS}
            examTypes={homeData?.examTypes || DEFAULT_EXAM_TYPES}
            filterState={filters}
            onFilterChange={setFilters}
            onReset={() =>
              setFilters({
                departmentId: null,
                semesterId: null,
                examTypeId: null,
                level: "all",
              })
            }
            totalFilteredCount={isFilterActive ? filteredTotal : undefined}
          />
        )}

        {/* 3. Recently Viewed Question Papers (Saved in localStorage) */}
        {!loading && !isFilterActive && (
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

        {/* 4. Filtered Question Papers View (When any filter is active) */}
        {!loading && isFilterActive && (
          <section className="pt-2 pb-12">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-2xl font-black text-foreground tracking-tight flex items-center gap-2">
                  <span>Filtered Examination Papers</span>
                  <span className="text-sm font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                    {filteredTotal} {filteredTotal === 1 ? "paper" : "papers"} found
                  </span>
                </h2>

                {/* Active Filter Badges */}
                <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground flex-wrap">
                  {selectedDeptObj && (
                    <span className="font-bold text-foreground bg-muted px-2.5 py-0.5 rounded-md flex items-center gap-1">
                      <span>Dept:</span>
                      <span className="text-primary">{selectedDeptObj.shortName}</span>
                    </span>
                  )}
                  {selectedExamObj && (
                    <span className="font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                      <span>Exam:</span>
                      <span>{selectedExamObj.name}</span>
                    </span>
                  )}
                  {selectedSemesterObj && (
                    <span className="font-bold text-foreground bg-muted px-2.5 py-0.5 rounded-md flex items-center gap-1">
                      <span>Semester:</span>
                      <span className="text-primary">{selectedSemesterObj.name}</span>
                    </span>
                  )}
                  {filters.level !== "all" && (
                    <span className="font-bold text-foreground bg-muted px-2.5 py-0.5 rounded-md">
                      Level: {filters.level}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() =>
                  setFilters({
                    departmentId: null,
                    semesterId: null,
                    examTypeId: null,
                    level: "all",
                  })
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-border/80 hover:bg-muted text-foreground transition-colors"
              >
                Clear all filters
              </button>
            </div>

            {filterLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <p className="text-xs font-semibold">Applying filters...</p>
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center gap-2">
                <BookOpen className="w-8 h-8 text-muted-foreground" />
                <h3 className="font-bold text-foreground text-base">No examination papers found</h3>
                <p className="text-xs text-muted-foreground max-w-sm">
                  No question papers match this exact combination of department, exam type, and semester. Try adjusting your filters.
                </p>
                <button
                  onClick={() =>
                    setFilters({
                      departmentId: null,
                      semesterId: null,
                      examTypeId: null,
                      level: "all",
                    })
                  }
                  className="mt-3 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredQuestions.map((q) => {
                  const examName = q.examType?.name || "Exam";
                  const isQuiz = examName.toLowerCase().includes("quiz");
                  const isFinal = examName.toLowerCase().includes("final");
                  const isMidterm = examName.toLowerCase().includes("mid");

                  const examBadgeClass = isQuiz
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : isFinal
                    ? "bg-purple-500/15 text-purple-600 dark:text-purple-400"
                    : "bg-primary/15 text-primary";

                  return (
                    <div
                      key={q.id}
                      onClick={() => handleSelectQuestion(q)}
                      className="group cursor-pointer rounded-2xl border border-border/70 bg-card hover:bg-muted/30 p-4 transition-all duration-200 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Badges */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-foreground">
                            {q.department?.shortName || "DIU"}
                          </span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${examBadgeClass}`}>
                            {examName}
                          </span>
                        </div>

                        {/* Course Name */}
                        <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-2 mb-2 leading-snug">
                          {q.course?.name}
                        </h3>
                      </div>

                      {/* Footer Info */}
                      <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground mt-2">
                        <span className="flex items-center gap-1 text-[11px] font-medium">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{q.semester?.name || "Semester"}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 text-primary font-bold text-xs group-hover:translate-x-1 transition-transform">
                          <span>View</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* If department is selected, also offer quick browsing of courses */}
            {filters.departmentId && departmentCourses.length > 0 && (
              <div className="mt-12 pt-8 border-t border-border/70">
                <div className="mb-4">
                  <h3 className="text-lg font-black text-foreground tracking-tight">
                    {selectedDeptObj?.name || "Department"} Courses ({departmentCourses.length})
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Click any course to explore all its archived examination papers
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {departmentCourses.slice(0, 15).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleSelectCourse(c)}
                      className="p-3.5 rounded-xl border border-border/60 bg-card hover:bg-muted/40 transition-all text-left flex items-center justify-between group shadow-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                          {c.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {c.publishedCount} {c.publishedCount === 1 ? "paper" : "papers"}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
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

        {/* 6. Comprehensive Academic Guide & Exam Preparation Manual */}
        <section className="mt-16 sm:mt-24 pt-12 border-t border-border/60">
          <div className="max-w-4xl mx-auto space-y-12">
            {/* Header */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Student Academic Resource</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Daffodil International University (DIU) Examination Preparation Manual
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                A structured guide on leveraging the DIU Question Bank to understand examination patterns, question weightings, and score higher in Midterm and Final evaluations.
              </p>
            </div>

            {/* Grid of Key Insights */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20">
                  <Award className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Marks Distribution</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  DIU courses typically allocate 35 marks to Continuous Assessment (quizzes, assignments, attendance, presentation), 25 marks to the Midterm, and 40 marks to the comprehensive Final Examination.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center border border-purple-500/20">
                  <Lightbulb className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Bloom&apos;s Taxonomy</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Examination questions are formulated according to Outcome-Based Education (OBE) principles, spanning remembering, analytical reasoning, system design, and practical programming problems.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20">
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Exam Time Management</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Midterm exams are typically 1.5 to 2 hours, while Final exams are 2 to 3 hours. Allocate approximately 1.5 to 2 minutes per mark to ensure ample time for review and verification.
                </p>
              </div>
            </div>

            {/* In-depth Article */}
            <div className="rounded-3xl border border-border/80 bg-card/70 p-6 sm:p-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
              <h3 className="text-lg font-bold text-foreground">
                How to Effectively Study with DIU Previous Year Questions
              </h3>
              <p>
                Practicing previous year question papers is one of the most reliable techniques for scoring high marks in university semester examinations. Here is how top students utilize the DIUSync Question Bank archive:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-1 text-xs sm:text-sm">
                <li>
                  <strong className="text-foreground">Identify Core Topic Recurrence:</strong> Most course syllabi contain 4 to 6 critical thematic modules that faculty members test consistently across successive academic terms (Spring, Summer, Fall).
                </li>
                <li>
                  <strong className="text-foreground">Simulate Timed Practice:</strong> Set a countdown timer and attempt answering an entire previous question paper without open notes to evaluate real exam condition speed.
                </li>
                <li>
                  <strong className="text-foreground">Compare Question Nuances Across Semesters:</strong> Different faculty coordination groups may frame algorithms or case studies differently. Comparing 3 or 4 historical papers reveals both standard theoretical and scenario-based questions.
                </li>
                <li>
                  <strong className="text-foreground">Focus on Clean Documentation:</strong> In computer science, software engineering, and mathematical papers, clear indentation, state diagrams, and well-commented pseudocode often earn partial marks even if the final calculation is incomplete.
                </li>
              </ul>

              <div className="p-4 rounded-2xl bg-secondary/60 border border-border/80 space-y-1 text-xs">
                <span className="font-bold text-foreground block">Academic Fair Use & Contribution Notice:</span>
                <p>
                  All examination question papers archived in DIUSync are contributed voluntarily by students and class representatives under Academic Fair Use doctrine solely for personal review, study, and educational research. DIUSync does not sell examination materials or claim proprietary authorship over official course questions.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Course Exams Modal */}
      <CourseExamModal
        course={activeCourseModal}
        onClose={() => setActiveCourseModal(null)}
        onSelectQuestion={handleSelectQuestion}
        initialExamType={selectedExamObj?.name || "All"}
        initialSemester={selectedSemesterObj?.name || "All"}
      />

      <SiteFooter />
    </div>
  );
}
