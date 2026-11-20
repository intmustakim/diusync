"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Layers, UserRound, Blocks, ChevronRight, Building2 } from "lucide-react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import {
  useLiveVersionId,
  useAllClasses,
  useDepartments,
  useDirectory,
  useSiteConfig,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { collectTeachers } from "@/lib/teachers";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

export default function Batches() {
  const { config } = useSiteConfig();
  useTrackVisit();
  const { departments } = useDepartments();
  const [selected, setSelected] = useState<string | null>(null);
  const department = findDepartment(departments, selected);
  const { versionId, loading: versionLoading } = useLiveVersionId(department.id);
  const { directory, loading } = useDirectory(versionId);
  const { classes } = useAllClasses(versionId);
  const teachers = useMemo(() => collectTeachers(classes), [classes]);
  const batches = Object.keys(directory)
    .filter((batch) => batch.toUpperCase() !== "UNKNOWN")
    .sort((a, b) => 
      b.localeCompare(a, undefined, { numeric: true })
    );

  const isLoading = useMinLoadingTime(loading || versionLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center">

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 sm:pb-16 pt-6 sm:pt-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] mb-3 shadow-xs">
              <Layers className="h-3.5 w-3.5 text-[var(--fg)]" />
              Batch directory
            </span>
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-extrabold sm:text-4xl tracking-tight text-[var(--fg)]">
              Batch Directory
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Pick a department, then open your section routine.
            </p>
          </div>
          <Link 
            href="/custom-routine" 
            className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--card)] hover:border-[var(--fg)]/40 px-4 py-2 text-xs font-semibold text-[var(--fg)] transition-all shadow-xs"
          >
            <Blocks className="h-4 w-4" /> 
            Build Custom Routine
            <ChevronRight className="h-3.5 w-3.5 text-[var(--muted)]" />
          </Link>
        </div>

        <div className="mt-6 mb-8">
          <Select value={department.id} onValueChange={setSelected}>
            <SelectTrigger className="w-full sm:max-w-md">
              <div className="flex items-center gap-2 overflow-hidden flex-1">
                <Building2 className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                <span className="truncate text-left text-sm">
                  <SelectValue placeholder="Select Department" />
                </span>
              </div>
            </SelectTrigger>
            <SelectContent>
              {departments.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {formatDeptName(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {batches.length === 0 ? (
          <p className="mt-10 rounded-[18px] border border-dashed border-[var(--border)] p-10 text-center text-xs sm:text-sm text-[var(--muted)]">
            {config.messages.noRoutine}
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch) => (
              <article
                key={batch}
                className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-5 shadow-xs transition-all hover:border-[var(--fg)]/50"
              >
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-[var(--fg)]">
                    <Layers className="h-4 w-4 text-[var(--muted)]" />
                    Batch {batch}
                  </h2>
                  <span className="text-xs font-mono text-[var(--muted)] tabular-nums">
                    {(directory[batch] ?? []).length} sections
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(directory[batch] ?? []).map((section) => (
                    <Link
                      key={section}
                      href={`/routine/${department.id}/${batch}/${section.toLowerCase()}`}
                      className="rounded-[8px] border border-[var(--border)] bg-[var(--fld)] px-3 py-1.5 text-xs font-mono font-bold text-[var(--fg)] transition-all hover:bg-[var(--fg)] hover:text-[var(--bg)]"
                    >
                      {section}
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
        {teachers.length > 0 ? (
          <section className="mt-12">
            <h2 className="flex items-center gap-2 font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-[var(--fg)] sm:text-2xl">
              <UserRound className="h-5 w-5 text-[var(--muted)]" />
              Teacher routines
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
              Tap an initial to see that teacher's full weekly schedule.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {teachers.map((teacher) => (
                <Link
                  key={teacher.key}
                  href={`/teacher/${department.id}/${teacher.key}`}
                  title={teacher.name}
                  className="rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs font-mono font-bold text-[var(--fg)] transition-all hover:border-[var(--fg)]"
                >
                  {teacher.initials}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Comprehensive Academic Routine Structure Guide */}
        <section className="mt-16 pt-10 border-t border-[var(--border)] space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[var(--muted)] block">Academic scheduling architecture</span>
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Understanding DIU Batch &amp; Section Organization
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              A comprehensive reference on how academic departments at Daffodil International University partition cohorts, assign room numbers, and coordinate weekly schedules.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 rounded-[18px] border border-[var(--border)] bg-[var(--card)] space-y-2 shadow-xs">
              <h3 className="font-bold text-sm text-[var(--fg)]">Batch &amp; Section Partitioning</h3>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Undergraduate cohorts are indexed by admission batch numbers (e.g., 48, 49, 52, 60). Within each batch, students are divided into sections (e.g., A, B, C, D, E) to keep class sizes optimized between 35 and 45 students per lecture.
              </p>
            </div>

            <div className="p-5 rounded-[18px] border border-[var(--border)] bg-[var(--card)] space-y-2 shadow-xs">
              <h3 className="font-bold text-sm text-[var(--fg)]">Theory vs. Lab Alignments</h3>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Standard theory courses run for 1 hour and 30 minutes per class, meeting twice a week. Practical laboratory courses run in continuous 3-hour blocks once a week in designated computing or electronics laboratories.
              </p>
            </div>

            <div className="p-5 rounded-[18px] border border-[var(--border)] bg-[var(--card)] space-y-2 shadow-xs">
              <h3 className="font-bold text-sm text-[var(--fg)]">Conflict Resolution &amp; CR Verification</h3>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                When room maintenance or faculty substitutions occur, Class Representatives (CRs) coordinate directly with departmental routine committees. DIUSync’s deterministic parser automatically verifies conflict-free room schedules.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
