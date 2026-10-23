"use client";
import { use } from "react";
import Link from "next/link";
import { GraduationCap, AlertTriangle, Users } from "lucide-react";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { RoutineView } from "@/components/RoutineView";
import { RoutineGrid } from "@/components/RoutineGrid";
import { ExamRoutineGrid } from "@/components/routine/ExamRoutineGrid";
import { ExportBar } from "@/components/ExportBar";
import {
  useLiveRoutine,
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
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function RoutinePage({ params }: { params: Promise<{ dept: string, batch: string, slug: string[] }> }) {
  const unwrappedParams = use(params);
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

  const { config } = useSiteConfig();
  useTrackVisit();
  const { departments } = useDepartments();
  const department = findDepartment(departments, unwrappedParams.dept);
  const {
    versionId,
    loading: versionLoading,
    kind: routineKind,
    examLabel,
    examEndsAt,
  } = useLiveRoutine(department.id);
  const { directory } = useDirectory(versionId);
  const { data: meta } = useDbValue<RoutineVersionMeta>(
    versionId ? `routines/versions/${versionId}/metadata` : null,
  );
  const { classes, loading } = useClasses(versionId, batch, sectionKey);
  const { classes: allSectionClasses } = useClasses(
    versionId,
    batch,
    routineKind === "exam" && sectionKey !== "ALL" ? "ALL" : null
  );

  const effectiveClasses =
    routineKind === "exam" && classes.length === 0 && allSectionClasses.length > 0
      ? allSectionClasses
      : classes;

  const { mappings } = useCourseMappings(department.id);

  // Map course names
  const mappedClasses = effectiveClasses.map((c) => ({
    ...c,
    courseName: mappings[c.courseCode || ""] || c.courseName || undefined,
  }));

  const availableSections = directory[batch] ?? [];
  const sectionMissing =
    !loading && !versionLoading && availableSections.length > 0 && effectiveClasses.length === 0;
  const semester = meta?.semester ?? "";
  const lastUpdated = meta?.uploadedAt
    ? new Date(meta.uploadedAt).toLocaleDateString()
    : "—";

  const { savedRoutine, saveRoutine, isLoaded } = usePersonalization();
  const isSaved = isLoaded && 
    savedRoutine?.department === department.id && 
    savedRoutine?.batch === batch && 
    savedRoutine?.section === sectionKey;
    
  const toggleSave = () => {
    if (isSaved) {
      saveRoutine(null);
    } else {
      saveRoutine({
        department: department.id,
        batch,
        section: sectionKey
      });
    }
  };

  // When a section is missing (e.g. they typed /41/A or /41/CS), we filter options.
  // If they typed A, we want to suggest CS-A, DS-A.
  // If they typed CS, we want to suggest CS-A, CS-B.
  const filteredSuggestions = availableSections.filter((s) => {
    if (slug.length === 1) {
      const q = slug[0].toUpperCase();
      return s === q || s.startsWith(`${q}-`) || s.endsWith(`-${q}`);
    }
    return true;
  });
  
  const suggestionsToDisplay = filteredSuggestions.length > 0 ? filteredSuggestions : availableSections;

  const isDataLoading = useMinLoadingTime(loading || versionLoading || !isLoaded);

  if (isDataLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen flex-col">


      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-8 sm:px-4 sm:py-10">
        <section className="overflow-hidden rounded-3xl border border-border bg-navy text-navy-foreground shadow-[var(--shadow-lift)]">
          <div className="hero-glow px-4 py-8 text-center sm:px-6 sm:py-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              {config.branding.logoUrl ? (
                <img
                  src={config.branding.logoUrl}
                  alt={`${config.branding.university} logo`}
                  className="h-8 w-8 object-contain"
                />
              ) : (
                <GraduationCap className="h-6 w-6" />
              )}
            </span>
            <h1 className="mt-4 text-xl font-bold sm:text-3xl">
              {config.branding.university}
            </h1>
            <p className="mt-1 text-sm opacity-80">
              Department of {department.name}
            </p>
            <p className="mt-6 text-2xl font-bold sm:text-4xl">
              {routineKind === "exam"
                ? (examLabel ? `${examLabel} Routine` : "Exam Routine")
                : config.routine.title}
              {semester ? `, ${semester}` : ""}
            </p>
            <p className="mt-4 inline-block rounded-full bg-white/15 px-5 py-2 text-sm font-semibold">
              Batch {batch} {displayMajor ? `• Major ${displayMajor} ` : ""}• {routineKind === "exam" && (displaySection.toUpperCase() === "ALL" || !displaySection) ? "Exam Schedule" : `Section ${displaySection}`}
            </p>
            <p className="mt-5 text-[11px] font-semibold tracking-[0.3em] opacity-75 sm:text-xs">
              {config.branding.motto}
            </p>
            {lastUpdated !== "—" && (
              <p className="mt-2 text-[10px] opacity-60">
                Last Updated: {lastUpdated}
              </p>
            )}
          </div>
        </section>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex-1 w-full">
            <ExportBar
              classes={mappedClasses as any}
              batch={batch}
              section={sectionKey}
              semester={semester}
              university={config.branding.university}
              department={`Department of ${department.name}`}
              motto={config.branding.motto}
              notice={config.routine.notice}
              creditText={config.branding.creditText}
              logoUrl={config.branding.posterLogoUrl || config.branding.logoUrl}
              isExam={routineKind === "exam"}
              examTerm={examLabel || "Exam Routine"}
              {...(meta?.effectiveFrom ? { effectiveFrom: meta.effectiveFrom } : {})}
            />
          </div>
          
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-center gap-3">
            <Link 
              href={`/routine-matcher?p=SECTION:${department.id}-${batch}-${sectionKey}`}
              className="w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:border-primary/50 px-4 py-2.5 text-sm font-semibold transition-all shadow-sm"
            >
              <Users className="h-4 w-4" />
              Routine Matcher
            </Link>
            {isLoaded && (
              <button
                onClick={toggleSave}
                className={`w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                  isSaved
                    ? "border-primary bg-primary/10 text-primary hover:bg-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.1)]"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground shadow-sm"
                }`}
              >
                {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                {isSaved ? "Saved as My Routine" : "Save as My Routine"}
              </button>
            )}
          </div>
        </div>

        {routineKind === "exam" ? (
          <div className="mt-4 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
            <span className="font-semibold">{examLabel} schedule is showing now.</span>{" "}
            {examEndsAt
              ? `Your class routine comes back after ${new Date(examEndsAt).toLocaleString()}.`
              : "Your class routine comes back once the exams finish."}
          </div>
        ) : null}


        <div className="mt-8">
          {sectionMissing ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <AlertTriangle className="mx-auto h-6 w-6 text-warning" />
              <p className="mt-3 text-sm font-semibold">
                {slug.length === 1 
                  ? `Please select a specific section or major for ${slug[0]}`
                  : `Section ${sectionKey} was not found for Batch ${batch}.`}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Available options:</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {suggestionsToDisplay.map((available) => {
                  let href = `/routine/${department.id}/${batch}/${available.toLowerCase()}`;
                  const parts = available.split('-');
                  if (parts.length === 2) {
                     href = `/routine/${department.id}/${batch}/${parts[0].toLowerCase()}/${parts[1].toLowerCase()}`;
                  }
                  return (
                    <Link
                      key={available}
                      href={href}
                      className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:border-primary hover:bg-secondary"
                    >
                      {available.replace('-', ' ')}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {routineKind === "exam" ? (
                <ExamRoutineGrid classes={mappedClasses as any} examLabel={examLabel || undefined} />
              ) : (
                <RoutineGrid classes={mappedClasses as any} />
              )}
              <RoutineView
                classes={mappedClasses as any}
                emptyMessage={config.messages.noRoutine}
                freeTodayMessage={config.messages.freeToday}
              />
            </div>
          )}
        </div>

        {config.routine.notice ? (
          <p className="mt-8 rounded-xl border border-border bg-secondary/50 p-4 text-sm text-muted-foreground">
            {config.routine.notice}
          </p>
        ) : null}
        {config.routine.footerNotice ? (
          <p className="mt-3 text-xs text-muted-foreground">
            {config.routine.footerNotice}
          </p>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
