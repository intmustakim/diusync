"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Book, GraduationCap } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";
import { SiteFooter } from "@/components/SiteFooter";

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
           name: mappings[c.courseCode] || c.courseName || "Unknown Course Name" 
         });
      }
    }
    
    return Array.from(courseMap.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [classes, mappings]);

  const isLoading = !isLoaded || versionLoading || classesLoading;

  return (
    <div className="flex flex-col min-h-screen pb-24">
      <div className="px-6 pt-10 pb-4 flex items-center gap-4 max-w-4xl mx-auto w-full">
        <Link href="/menu" className="p-2 -ml-2 rounded-full hover:bg-secondary/50 transition-colors">
           <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight">Registered Courses</h1>
      </div>

      <div className="px-6 mt-2 max-w-4xl mx-auto w-full">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
             <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin mb-4" />
             <p>Loading your courses...</p>
          </div>
        ) : !savedRoutine ? (
          <div className="bg-card border border-border/50 rounded-2xl p-8 flex flex-col items-center text-center shadow-sm">
            <div className="bg-primary/10 h-16 w-16 rounded-full flex items-center justify-center mb-4">
               <GraduationCap className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-lg font-bold mb-2">No Routine Saved</h2>
            <p className="text-sm text-muted-foreground mb-6">
              You need to save your class routine first to see your registered courses here.
            </p>
            <Link 
              href="/"
              className="bg-primary text-primary-foreground px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              Find Routine
            </Link>
          </div>
        ) : uniqueCourses.length === 0 ? (
          <div className="bg-card border border-border/50 rounded-2xl p-8 flex flex-col items-center text-center shadow-sm">
             <div className="bg-muted h-16 w-16 rounded-full flex items-center justify-center mb-4">
               <Book className="h-8 w-8 text-muted-foreground" />
             </div>
             <h2 className="text-lg font-bold mb-2">No Courses Found</h2>
             <p className="text-sm text-muted-foreground">
               We couldn't find any courses for Batch {savedRoutine.batch}, Section {savedRoutine.section}.
             </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
             <div className="text-xs font-semibold text-muted-foreground mb-2 flex items-center justify-between">
                <span>BATCH {savedRoutine.batch} • SEC {savedRoutine.section}</span>
                <span>{uniqueCourses.length} COURSES</span>
             </div>
             {uniqueCourses.map((course) => (
               <div key={course.code} className="bg-card border border-border/50 rounded-2xl p-4 shadow-sm hover:border-primary/40 transition-colors flex items-center gap-4">
                 <div className="bg-blue-500/10 p-3 rounded-xl shrink-0">
                   <Book className="h-5 w-5 text-blue-500" />
                 </div>
                 <div className="flex flex-col">
                   <h3 className="font-bold text-base text-foreground">{course.code}</h3>
                   <span className="text-xs text-muted-foreground">{course.name}</span>
                 </div>
               </div>
             ))}
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}
