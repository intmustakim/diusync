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
    <div className="flex min-h-screen flex-col">

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 sm:pb-14 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl tracking-tight">Batch <span className="text-primary">Overview</span></h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Pick a department, then open your section.
            </p>
          </div>
          <Link 
            href="/custom-routine" 
            className="group flex items-center gap-2 bg-primary/10 text-primary px-5 py-2.5 rounded-2xl text-sm font-bold hover:bg-primary/20 transition-all active:scale-95 border border-primary/20 shadow-sm"
          >
            <Blocks className="h-5 w-5" /> 
            Build Custom Routine
            <ChevronRight className="h-4 w-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
          </Link>
        </div>

        <div className="mt-6">
          <Select value={department.id} onValueChange={setSelected}>
            <SelectTrigger className="w-full sm:max-w-md h-12 font-semibold bg-card border-border shadow-[var(--shadow-soft)]">
              <div className="flex items-center gap-2 overflow-hidden flex-1">
                <Building2 className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate text-left">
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
          <p className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {config.messages.noRoutine}
          </p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch) => (
              <article
                key={batch}
                className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
              >
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Layers className="h-4 w-4 text-primary" />
                  Batch {batch}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {(directory[batch] ?? []).length} sections
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(directory[batch] ?? []).map((section) => (
                    <Link
                      key={section}
                      href={`/routine/${department.id}/${batch}/${section.toLowerCase()}`}
                      className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary hover:bg-secondary"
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
            <h2 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
              <UserRound className="h-5 w-5 text-primary" />
              Teacher routines
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tap an initial to see that teacher's full weekly schedule.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {teachers.map((teacher) => (
                <Link
                  key={teacher.key}
                  href={`/teacher/${department.id}/${teacher.key}`}
                  title={teacher.name}
                  className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary hover:bg-secondary"
                >
                  {teacher.initials}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Comprehensive Academic Routine Structure Guide */}
        <section className="mt-16 pt-10 border-t border-border/60 space-y-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20">
              <Layers className="h-3.5 w-3.5" />
              <span>Academic Scheduling Architecture</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              Understanding DIU Batch & Section Organization
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              A comprehensive reference on how academic departments at Daffodil International University partition cohorts, assign room numbers, and coordinate weekly schedules.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Batch & Section Partitioning</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Undergraduate cohorts are indexed by admission batch numbers (e.g., 48, 49, 52, 60). Within each batch, students are divided into sections (e.g., A, B, C, D, E) to keep class sizes optimized between 35 and 45 students per lecture.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Theory vs. Lab Alignments</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Standard theory courses run for 1 hour and 30 minutes per class, meeting twice a week. Practical laboratory courses run in continuous 3-hour blocks once a week in designated computing or electronics laboratories.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Conflict Resolution & CR Verification</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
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
