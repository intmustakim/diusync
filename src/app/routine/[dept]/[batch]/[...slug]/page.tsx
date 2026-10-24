"use client";
import { Suspense } from "react";
import { RoutinePageContent } from "@/components/routine/RoutinePageContent";
import { PageLoader } from "@/components/PageLoader";

export default function RoutinePage(props: {
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
}) {
  return (
    <Suspense fallback={<PageLoader />}>
      <RoutinePageContent {...props} forceExam={false} />
    </Suspense>
  );
}
