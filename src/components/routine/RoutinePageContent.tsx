"use client";

import { use, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { ExamRoutineGrid } from "@/components/routine/ExamRoutineGrid";
import { RoutineHeaderCard } from "@/components/routine/RoutineHeaderCard";
import { RoutineActionBar } from "@/components/routine/RoutineActionBar";
import { WeeklyGrid } from "@/components/routine/WeeklyGrid";
import { RoutineListTabs } from "@/components/routine/RoutineListTabs";
import { RoutineEmptyState } from "@/components/routine/RoutineEmptyState";
import { RoutineSkeleton } from "@/components/routine/RoutineSkeleton";
import { CalendarDays } from "lucide-react";
import {
  useLiveRoutine,
  useActiveExamVersionId,
  useClasses,
  useDbValue,
  useDepartments,
  useDirectory,
  useSiteConfig,
  useCourseMappings,
} from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import type { RoutineVersionMeta } from "@/lib/types";
import { usePersonalization } from "@/hooks/use-personalization";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { useSweExamRoutine } from "@/hooks/use-swe-exam";
import { useBbaClassRoutine, useBbaExamRoutine } from "@/hooks/use-bba-routine";
import { useDiuhubRoutine, isDiuhubDeptId } from "@/hooks/use-diuhub-routine";

export function RoutinePageContent({
  params,
  forceExam = false,
}: {
  params: Promise<{ dept: string; batch: string; slug: string[] }>;
  forceExam?: boolean;
}) {
  const unwrappedParams = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();

  const { config, loading: configLoading } = useSiteConfig();
  const isExamEnabled = Boolean(config?.examMode?.enabled);

  const isExplicitExam =
    (forceExam ||
      searchParams.get("type") === "exam" ||
      searchParams.get("exam") === "1") &&
    isExamEnabled;

  // Seamless redirect:
  // 1. If examMode is OFF and user lands on an exam route (/exams/... or ?type=exam), migrate them to class routine
  useEffect(() => {
    if (!configLoading && !isExamEnabled && (forceExam || searchParams.get("type") === "exam" || searchParams.get("exam") === "1")) {
      const slugPath = unwrappedParams.slug.map((s) => s.toLowerCase()).join("/");
      router.replace(`/routine/${unwrappedParams.dept}/${unwrappedParams.batch}/${slugPath}`);
    }
  }, [configLoading, isExamEnabled, forceExam, searchParams, unwrappedParams, router]);

  // 2. If examMode is ON and user lands on /routine/... with ?type=exam, migrate them to clean /exams/...
  useEffect(() => {
    if (isExamEnabled && !forceExam && (searchParams.get("type") === "exam" || searchParams.get("exam") === "1")) {
      const slugPath = unwrappedParams.slug.map((s) => s.toLowerCase()).join("/");
      router.replace(`/exams/${unwrappedParams.dept}/${unwrappedParams.batch}/${slugPath}`);
    }
  }, [isExamEnabled, forceExam, searchParams, unwrappedParams, router]);

  const batch = unwrappedParams.batch;
  const slug = unwrappedParams.slug.map((s) => s.toUpperCase());

  let sectionKey = "";
  let displaySection = "";
  let displayMajor = "";

  if (slug.length >= 2) {
    displayMajor = slug[0];
    displaySection = slug[1];
    sectionKey = `${displayMajor}-${displaySection}`;
  } else {
    displaySection = slug[0];
    sectionKey = displaySection;
  }

  useTrackVisit();
  const { departments } = useDepartments();
  const department = findDepartment(departments, unwrappedParams.dept);

  const { versionId: activeExamId, loading: examLoading } = useActiveExamVersionId(department.id);
  const { data: activeExamMeta } = useDbValue<RoutineVersionMeta>(
    isExamEnabled && activeExamId ? `routines/versions/${activeExamId}/metadata` : null
  );

  const {
    versionId: liveVersionId,
    loading: liveLoading,
  } = useLiveRoutine(department.id);

  const isSwe = department.id.toLowerCase() === "swe";
  const isSweExam = isSwe && isExplicitExam;
  const isBba = department.id.toLowerCase() === "bba";
  const isBbaClass = isBba && !isExplicitExam;
  const isBbaExam = isBba && isExplicitExam;
  const isDiuhubClass = isDiuhubDeptId(department.id) && !isExplicitExam;

  const { savedRoutine, saveRoutine, isLoaded } = usePersonalization();

  const {
    classes: sweClasses,
    availableSections: sweAvailableSections,
    activeSection: sweActiveSection,
    loading: sweLoading,
    examMeta: sweExamMeta,
  } = useSweExamRoutine(batch, sectionKey, {
    savedSection:
      savedRoutine?.department === department.id && savedRoutine?.batch === batch
        ? savedRoutine.section
        : null,
    enabled: isSweExam,
  });

  const {
    classes: bbaClassClasses,
    availableSections: bbaClassSections,
    semester: bbaClassSemester,
    loading: bbaClassLoading,
  } = useBbaClassRoutine(batch, sectionKey, { enabled: isBbaClass });

  const {
    classes: bbaExamClasses,
    availableSections: bbaExamSections,
    loading: bbaExamLoading,
    examMeta: bbaExamMeta,
  } = useBbaExamRoutine(batch, sectionKey, { enabled: isBbaExam });

  const {
    classes: diuhubClasses,
    availableSections: diuhubSections,
    version: diuhubVersion,
    loading: diuhubLoading,
  } = useDiuhubRoutine(department.id, batch, sectionKey, { enabled: isDiuhubClass });

  const versionId = isExplicitExam ? activeExamId : liveVersionId;
  const routineKind: "class" | "exam" = isExplicitExam ? "exam" : "class";
  const examLabel = isSweExam
    ? sweExamMeta.examTerm === "final"
      ? "Final exam"
      : "Mid exam"
    : isBbaExam
    ? bbaExamMeta.examTerm === "final"
      ? "Final exam"
      : "Mid exam"
    : isExplicitExam && activeExamId
    ? activeExamMeta?.examTerm === "final"
      ? "Final exam"
      : "Mid exam"
    : null;
  const examEndsAt = isSweExam || isBbaExam
    ? null
    : isExplicitExam && activeExamId
    ? activeExamMeta?.examEndsAt ?? null
    : null;
  const versionLoading = isSweExam
    ? sweLoading
    : isBbaExam
    ? bbaExamLoading
    : isBbaClass
    ? bbaClassLoading
    : isDiuhubClass
    ? diuhubLoading
    : isExplicitExam
    ? examLoading
    : liveLoading;

  const { directory } = useDirectory(isBba || isDiuhubClass ? null : versionId);
  const { data: meta } = useDbValue<RoutineVersionMeta>(
    !isBba && !isDiuhubClass && versionId ? `routines/versions/${versionId}/metadata` : null
  );
  const { classes, loading } = useClasses(
    isBba || isDiuhubClass ? null : versionId,
    batch,
    sectionKey
  );
  const effectiveClasses = isSweExam
    ? sweClasses
    : isBbaExam
    ? bbaExamClasses
    : isBbaClass
    ? bbaClassClasses
    : isDiuhubClass
    ? diuhubClasses
    : classes;
  const effectiveLoading = isSweExam
    ? sweLoading
    : isBbaExam
    ? bbaExamLoading
    : isBbaClass
    ? bbaClassLoading
    : isDiuhubClass
    ? diuhubLoading
    : loading;

  const { mappings } = useCourseMappings(department.id);

  // Map course names
  const mappedClasses = effectiveClasses.map((c) => ({
    ...c,
    courseName: mappings[c.courseCode || ""] || c.courseName || undefined,
  }));

  const availableSections = isSweExam
    ? sweAvailableSections
    : isBbaExam
    ? bbaExamSections
    : isBbaClass
    ? bbaClassSections
    : isDiuhubClass
    ? diuhubSections
    : directory[batch] ?? [];
  const sectionMissing =
    !isSweExam &&
    !effectiveLoading &&
    !versionLoading &&
    availableSections.length > 0 &&
    effectiveClasses.length === 0;

  const semester = isSweExam
    ? sweExamMeta.semester
    : isBbaExam
    ? bbaExamMeta.semester
    : isBbaClass
    ? bbaClassSemester
    : isDiuhubClass
    ? diuhubVersion
      ? `v${diuhubVersion}`
      : ""
    : meta?.semester ?? "";
  const lastUpdated = isSweExam
    ? "Live DIU Exam Portal"
    : isBba
    ? "Live BBA Archive API"
    : isDiuhubClass
    ? "Live DIUHub Routine"
    : meta?.uploadedAt
    ? new Date(meta.uploadedAt).toLocaleDateString()
    : "—";

  const currentSectionKey = isSweExam ? sweActiveSection : sectionKey;
  const isSaved =
    isLoaded &&
    savedRoutine?.department === department.id &&
    savedRoutine?.batch === batch &&
    savedRoutine?.section === currentSectionKey;

  const toggleSave = () => {
    if (isSaved) {
      saveRoutine(null);
    } else {
      saveRoutine({
        department: department.id,
        batch,
        section: currentSectionKey,
      });
    }
  };

  // When a section is missing (e.g. they typed /41/A or /41/CS), we filter options.
  const filteredSuggestions = availableSections.filter((s) => {
    if (slug.length === 1) {
      const q = slug[0].toUpperCase();
      return s === q || s.startsWith(`${q}-`) || s.endsWith(`-${q}`);
    }
    return true;
  });

  const suggestionsToDisplay =
    filteredSuggestions.length > 0 ? filteredSuggestions : availableSections;

  const isDataLoading = useMinLoadingTime(effectiveLoading || versionLoading || !isLoaded);

  const routePrefix = isExplicitExam ? "exams" : "routine";

  if (isDataLoading || (!configLoading && !isExamEnabled && forceExam)) {
    return <RoutineSkeleton />;
  }

  const matcherUrl = `/routine-matcher?p=SECTION:${department.id}-${batch}-${currentSectionKey}`;

  const suggestedOptions = suggestionsToDisplay.map((available) => {
    let href = `/${routePrefix}/${department.id}/${batch}/${available.toLowerCase()}`;
    const parts = available.split("-");
    if (parts.length === 2) {
      href = `/${routePrefix}/${department.id}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`;
    }
    return {
      label: available.replace("-", " "),
      href,
    };
  });

  return (
    <div className="flex min-h-screen w-full flex-col items-center">
      <main id="top" className="w-full flex-1">
        <div className="w">
          <div className="ph" />

          {/* 1. ROUTINE HEADER CARD */}
          <RoutineHeaderCard
            university={config.branding.university}
            department={department.name}
            semester={semester}
            batch={batch}
            section={currentSectionKey}
            lastUpdated={lastUpdated !== "—" ? lastUpdated : undefined}
            motto={config.branding.motto}
            title={routineKind === "exam" ? `${examLabel || "Exam"} Routine${semester ? `, ${semester}` : ""}` : undefined}
          />

          {/* 2. ACTION BAR */}
          <RoutineActionBar
            classes={mappedClasses as any}
            batch={batch}
            section={currentSectionKey}
            semester={semester}
            university={config.branding.university}
            department={`Department of ${department.name}`}
            motto={config.branding.motto}
            notice={config.routine.notice}
            effectiveFrom={meta?.effectiveFrom}
            matcherUrl={matcherUrl}
            isSaved={Boolean(isSaved)}
            onToggleSave={toggleSave}
            isExam={routineKind === "exam"}
            examTerm={examLabel || undefined}
          />

          {routineKind === "exam" && (
            <>
              {/* Space / gap between action bar and exam banner */}
              <div style={{ height: "18px" }} aria-hidden="true" />

              <div className="flex items-center gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--card)] px-4 py-3 shadow-xs">
                <div className="w-8 h-8 rounded-[8px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--fg)]">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 text-xs sm:text-sm">
                  <span className="font-bold text-[var(--fg)]">
                    {examLabel || "Exam"} schedule is showing now.
                  </span>{" "}
                  <span className="text-[var(--muted)]">
                    {examEndsAt
                      ? `Your class routine returns after ${new Date(examEndsAt).toLocaleDateString()}.`
                      : isSweExam
                      ? sweExamMeta.seatPlanLive
                        ? "Official Department of Software Engineering Exam Routine & Live Seat Plan."
                        : "Official updated exam routine is live. Seat plan rooms & columns will appear automatically once published."
                      : "Your class routine comes back once the exams finish."}
                  </span>
                </div>
              </div>

              {/* Space / gap between exam banner and exam routine grid */}
              <div style={{ height: "18px" }} aria-hidden="true" />
            </>
          )}

          {/* 3. MAIN CONTENT: MISSING SECTION OR ROUTINE DISPLAY */}
          {sectionMissing ? (
            <div className="mt-8">
              <RoutineEmptyState
                type="section-missing"
                title={
                  slug.length === 1
                    ? `Please select a specific section or major for ${slug[0]}`
                    : `Section ${sectionKey} was not found for Batch ${batch}.`
                }
                description="We could not find classes for this section. Please choose one of the available sections below:"
                suggestedSections={suggestedOptions}
                actionText="Back to routine search"
                actionHref="/batches"
              />
            </div>
          ) : (
            <>
              {routineKind === "exam" ? (
                <div>
                  <ExamRoutineGrid
                    classes={mappedClasses as any}
                    examLabel={examLabel || undefined}
                  />
                </div>
              ) : (
                <>
                  {/* ROUTINE TIMETABLE (Today | Week list | Week grid switcher) */}
                  <RoutineListTabs
                    classes={mappedClasses as any}
                    section={currentSectionKey}
                  />
                </>
              )}
            </>
          )}

          {config.routine.notice ? (
            <p className="mt-8 rounded-[12px] border border-[var(--bd)] bg-[var(--sub)] p-4 text-xs sm:text-sm text-[var(--mut)]">
              {config.routine.notice}
            </p>
          ) : null}

          {config.routine.footerNotice ? (
            <p className="mt-3 text-xs text-[var(--mut)]">{config.routine.footerNotice}</p>
          ) : null}

          <div style={{ height: "72px" }} />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
