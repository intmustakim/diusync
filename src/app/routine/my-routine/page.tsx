"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useClasses, useDbValue, useDepartments, useLiveRoutine, useTeachers } from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import type { RoutineVersionMeta } from "@/lib/types";
import { MyRoutineView } from "@/components/routine/MyRoutineView";
import { useTrackVisit } from "@/lib/analytics";

export default function MyRoutinePage() {
  const router = useRouter();
  const { savedRoutine, isLoaded } = usePersonalization();
  const { departments } = useDepartments();
  useTrackVisit();

  // Redirect if no routine is saved once personalization is loaded
  useEffect(() => {
    if (isLoaded && !savedRoutine) {
      router.replace("/batches");
    }
  }, [isLoaded, savedRoutine, router]);

  const deptId = savedRoutine?.department || "swe";
  const batch = savedRoutine?.batch || "";
  const sectionKey = savedRoutine?.section || "";

  const department = findDepartment(departments, deptId);
  const { versionId } = useLiveRoutine(department.id);
  
  const { data: meta } = useDbValue<RoutineVersionMeta>(
    versionId ? `routines/versions/${versionId}/metadata` : null,
  );
  
  const { classes, loading } = useClasses(versionId, batch, sectionKey);
  const { teachers } = useTeachers();

  // If still loading personalization or if there's no saved routine (before redirect happens), return a blank screen or loader
  if (!isLoaded || !savedRoutine) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="bg-[#0a0a0f] min-h-screen">
      {loading ? (
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <MyRoutineView 
          classes={classes}
          departmentName={department.name}
          departmentId={department.id}
          batch={batch}
          section={sectionKey}
          semester={meta?.semester || ""}
          effectiveFrom={meta?.effectiveFrom || (meta?.uploadedAt ? new Date(meta.uploadedAt).toLocaleDateString() : undefined)}
          teachers={teachers}
          onRefresh={() => window.location.reload()}
          onSettings={() => router.push("/menu")}
        />
      )}
    </div>
  );
}
