"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QuestionBankHero } from "@/components/questionbank/QuestionBankHero";
import { MostViewedSection } from "@/components/questionbank/MostViewedSection";
import { RecentlyAddedSection } from "@/components/questionbank/RecentlyAddedSection";
import { ShareExamBanner } from "@/components/questionbank/ShareExamBanner";
import { CourseExamModal } from "@/components/questionbank/CourseExamModal";
import { 
  Department, Course, QuestionSummary, QuestionBankHomeData 
} from "@/lib/questionbank";
import { Loader2, ArrowRight, BookOpen, Layers } from "lucide-react";

export default function QuestionBankPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [homeData, setHomeData] = useState<QuestionBankHomeData | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [activeCourseModal, setActiveCourseModal] = useState<Course | null>(null);

  useEffect(() => {
    // Fetch home data and courses in parallel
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

  // If a department is selected from the pills, show department courses
  const filteredDeptCourses = selectedDepartmentId
    ? allCourses.filter((c) => c.departmentId === selectedDepartmentId)
    : [];

  const selectedDeptObj = homeData?.departments.find(
    (d) => d.id === selectedDepartmentId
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
          selectedDepartmentId={selectedDepartmentId}
          onSelectDepartment={setSelectedDepartmentId}
          onSelectCourse={handleSelectCourse}
        />

        {/* Loading Indicator */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm font-semibold">Loading question bank...</p>
          </div>
        )}

        {/* 2. If Department is selected, show its course catalog */}
        {!loading && selectedDepartmentId && (
          <section className="pt-6 pb-10">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-2xl font-black text-foreground tracking-tight">
                  {selectedDeptObj?.name || "Department"} Courses
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {filteredDeptCourses.length} courses with past question papers
                </p>
              </div>

              <button
                onClick={() => setSelectedDepartmentId(null)}
                className="text-xs font-semibold px-3 py-1.5 rounded-full bg-muted hover:bg-muted/80 text-foreground"
              >
                Clear filter
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredDeptCourses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleSelectCourse(c)}
                  className="p-4 rounded-2xl border border-border/60 bg-card hover:bg-muted/40 transition-all text-left flex items-center justify-between group shadow-xs hover:shadow-sm"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.publishedCount} {c.publishedCount === 1 ? "paper" : "papers"} available
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3. Main Sections (Matching the user's design when no specific department filter is applied) */}
        {!loading && !selectedDepartmentId && (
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

            {/* Just Sat An Exam? Banner */}
            <ShareExamBanner />
          </>
        )}
      </div>

      {/* Course Exams Modal */}
      <CourseExamModal
        course={activeCourseModal}
        onClose={() => setActiveCourseModal(null)}
        onSelectQuestion={handleSelectQuestion}
      />
    </div>
  );
}
