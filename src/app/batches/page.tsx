"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Layers, UserRound } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import {
  useLiveVersionId,
  useAllClasses,
  useDepartments,
  useDirectory,
  useSiteConfig,
} from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { collectTeachers } from "@/lib/teachers";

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
  const batches = Object.keys(directory);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-14">
        <h1 className="text-2xl font-bold sm:text-4xl">Batch overview</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pick a department, then open your section.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {departments.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelected(item.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                item.id === department.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card hover:bg-secondary"
              }`}
            >
              {item.shortName || item.name}
            </button>
          ))}
        </div>

        {loading || versionLoading ? (
          <p className="mt-10 text-sm text-muted-foreground">
            {config.messages.loading}
          </p>
        ) : batches.length === 0 ? (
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
      </main>
      <SiteFooter />
    </div>
  );
}
