"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useClasses, useDbValue, useDepartments, useLiveRoutine, useTeachers, useGlobalLiveVersionIds, useAllGlobalClasses, useAllCourseMappings } from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { classesForTeacher } from "@/lib/teachers";
import type { RoutineVersionMeta } from "@/lib/types";
import { MyRoutineView } from "@/components/routine/MyRoutineView";
import { useTrackVisit } from "@/lib/analytics";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function MyRoutinePage() {
  const router = useRouter();
  const { savedRoutine, savedTeacher, isLoaded } = usePersonalization();
  const { departments } = useDepartments();
  useTrackVisit();

  const [activeProfile, setActiveProfile] = useState<"student" | "teacher">("student");

  useEffect(() => {
    if (isLoaded) {
      if (!savedRoutine && !savedTeacher) {
        router.replace("/batches");
      } else if (savedTeacher && !savedRoutine) {
        setActiveProfile("teacher");
      } else if (savedRoutine && !savedTeacher) {
        setActiveProfile("student");
      } else if (savedRoutine && savedTeacher) {
        // If both exist, we stick to the default "student", but the user can toggle
      }
    }
  }, [isLoaded, savedRoutine, savedTeacher, router]);

  // STUDENT DATA
  const deptId = savedRoutine?.department || "swe";
  const batch = savedRoutine?.batch || "";
  const sectionKey = savedRoutine?.section || "";
  const department = findDepartment(departments, deptId);
  const { versionId: studentVersionId, kind: studentKind, examLabel: studentExamLabel } = useLiveRoutine(department.id);
  const { classes: studentClasses, loading: studentLoading } = useClasses(studentVersionId, batch, sectionKey);
  const { classes: studentAllClasses } = useClasses(
    studentVersionId,
    batch,
    studentKind === "exam" && sectionKey !== "ALL" ? "ALL" : null
  );

  const effectiveStudentClasses =
    studentKind === "exam" && studentClasses.length === 0 && studentAllClasses.length > 0
      ? studentAllClasses
      : studentClasses;

  // TEACHER DATA
  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes: allGlobalClasses, loading: globalLoading } = useAllGlobalClasses(versionIds);
  const teacherClasses = useMemo(() => {
    if (!savedTeacher) return [];
    return classesForTeacher(allGlobalClasses, savedTeacher.initials, savedTeacher.department || null);
  }, [allGlobalClasses, savedTeacher]);

  const activeVersionId = activeProfile === "student" ? studentVersionId : (versionIds.length > 0 ? versionIds[0] : null);
  const { data: meta } = useDbValue<RoutineVersionMeta>(
    activeVersionId ? `routines/versions/${activeVersionId}/metadata` : null
  );

  const { teachers } = useTeachers();
  const { mappings } = useAllCourseMappings();

  const loading = activeProfile === "student" ? studentLoading : (versionLoading || globalLoading);
  
  // Map course names for active classes
  const rawActiveClasses = activeProfile === "student" ? effectiveStudentClasses : teacherClasses;
  const activeClasses = useMemo(() => {
    return rawActiveClasses.map(c => ({
      ...c,
      courseName: mappings[c.courseCode || ""] || c.courseName || undefined
    }));
  }, [rawActiveClasses, mappings]);

  const subtitle = activeProfile === "student" ? `Dept. of ${department.name}` : (savedTeacher?.name || `Teacher ${savedTeacher?.initials}`);
  const activeDeptId = activeProfile === "student" ? department.id : (savedTeacher?.department || "all");

  const isLoading = useMinLoadingTime(loading || !isLoaded);

  if (isLoading || (!savedRoutine && !savedTeacher)) {
    return <PageLoader />;
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Profile Toggle (if both exist) */}
      {savedRoutine && savedTeacher && (
        <div className="w-full bg-background/85 backdrop-blur-3xl p-3 border-b border-border/10 flex justify-center sticky top-0 z-50">
          <div className="flex bg-card border border-border/40 shadow-sm rounded-2xl p-1.5 backdrop-blur-md w-full max-w-[300px]">
            <button 
              onClick={() => setActiveProfile("student")} 
              className={`flex-1 py-1.5 text-[13px] font-bold rounded-xl transition-all duration-300 ${activeProfile === "student" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
            >
              Student
            </button>
            <button 
              onClick={() => setActiveProfile("teacher")} 
              className={`flex-1 py-1.5 text-[13px] font-bold rounded-xl transition-all duration-300 ${activeProfile === "teacher" ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
            >
              Teacher
            </button>
          </div>
        </div>
      )}

      <MyRoutineView 
          classes={activeClasses as any}
          subtitle={subtitle}
          departmentId={activeDeptId}
          batch={activeProfile === "student" ? batch : undefined}
          section={activeProfile === "student" ? sectionKey : undefined}
          semester={meta?.semester || ""}
          effectiveFrom={meta?.effectiveFrom || (meta?.uploadedAt ? new Date(meta.uploadedAt).toLocaleDateString() : undefined)}
          teachers={teachers}
          isExam={activeProfile === "student" && studentKind === "exam"}
          examLabel={studentExamLabel || "Exam"}
          onRefresh={() => window.location.reload()}
          onSettings={() => router.push("/menu")}
      />
    </div>
  );
}
