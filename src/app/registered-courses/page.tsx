"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Book, GraduationCap, ArrowRight } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHeader } from "@/components/shared/PageHeader";

export default function RegisteredCoursesPage() {
  const { savedRoutine, isLoaded } = usePersonalization();
  
  // Try to find the active version for the department
  const { versionId, loading: versionLoading } = useLiveVersionId(savedRoutine?.department);
  
  // Fetch classes for this batch and section
  const { classes, loading: classesLoading } = useClasses(
    versionId,
    savedRoutine?.batch || null,
    savedRoutine?.section || null
  );

  // Fetch course mappings for the department
  const { mappings } = useCourseMappings(savedRoutine?.department || undefined);

  // Extract unique courses
  const uniqueCourses = useMemo(() => {
    if (!classes || classes.length === 0) return [];
    
    const courseMap = new Map<string, { code: string; name: string }>();
    
    for (const c of classes) {
      if (c.courseCode) {
         courseMap.set(c.courseCode, { 
           code: c.courseCode, 
           name: mappings[c.courseCode] || c.courseName || "Course Title" 
         });
      }
    }
    
    return Array.from(courseMap.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [classes, mappings]);

  const isLoading = !isLoaded || versionLoading || classesLoading;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full">
        <div className="w">
          <PageHeader
            eyebrow="Academic profile"
            eyebrowIcon={GraduationCap}
            title="Registered Courses"
            description="All active courses assigned to your current saved batch and section routine."
          />

          <div className="mt-6">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-[var(--muted)] border border-[var(--border)] rounded-[18px] bg-[var(--card)]">
                <div className="h-6 w-6 rounded-full border-2 border-[var(--fg)] border-t-transparent animate-spin mb-4" />
                <p className="text-sm font-medium">Loading your courses...</p>
              </div>
            ) : !savedRoutine ? (
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-8 sm:p-12 flex flex-col items-center text-center shadow-xs">
                <div className="bg-[var(--sub)] border border-[var(--border)] h-14 w-14 rounded-[12px] flex items-center justify-center mb-4 text-[var(--fg)]">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold font-display text-[var(--fg)] mb-2">No Routine Saved</h2>
                <p className="text-sm text-[var(--muted)] max-w-md mb-6">
                  You need to save your class routine first to see your registered courses here.
                </p>
                <Link 
                  href="/batches"
                  className="bg-primary text-primary-foreground px-5 py-2.5 rounded-[8px] text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
                >
                  Find & Save Routine <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : uniqueCourses.length === 0 ? (
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-8 sm:p-12 flex flex-col items-center text-center shadow-xs">
                <div className="bg-[var(--sub)] border border-[var(--border)] h-14 w-14 rounded-[12px] flex items-center justify-center mb-4 text-[var(--muted)]">
                  <Book className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold font-display text-[var(--fg)] mb-2">No Courses Found</h2>
                <p className="text-sm text-[var(--muted)] max-w-md">
                  We could not find any active courses for Batch {savedRoutine.batch}, Section {savedRoutine.section}.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div className="inline-flex items-center gap-2">
                    <span className="rounded-full bg-[var(--sub)] border border-[var(--border)] px-3 py-1 text-xs font-semibold text-[var(--fg)]">
                      Batch {savedRoutine.batch} · Sec {savedRoutine.section}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    {uniqueCourses.length} Courses
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {uniqueCourses.map((course) => (
                    <div
                      key={course.code}
                      className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-4 sm:p-5 shadow-xs hover:border-[var(--fg)]/30 transition-colors flex items-center gap-4"
                    >
                      <div className="bg-[var(--sub)] border border-[var(--border)] p-3 rounded-[12px] shrink-0 text-[var(--fg)]">
                        <Book className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <h3 className="font-bold text-base font-display text-[var(--fg)]">{course.code}</h3>
                        <span className="text-xs text-[var(--muted)] truncate font-medium mt-0.5">{course.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
