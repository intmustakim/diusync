"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./batches.css";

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
import { useBbaClassDirectory } from "@/hooks/use-bba-routine";
import { isLiveDeptId, useDeptRoutineDirectory } from "@/hooks/use-dept-routine";
import { PageLoader } from "@/components/PageLoader";

function parseSearch(v: string) {
  v = v.trim().toUpperCase();
  if (!v) return null;
  const m = v.match(/^(UC|[0-9]{1,3})[ _-]*(.*)$/);
  if (!m) return null;
  const sec = m[2].replace(/[ _]+/g, "-").replace(/^-+|-+$/g, "");
  return { b: m[1], s: sec };
}

function groupSections(secs: string[]) {
  const g: Record<string, string[]> = {};
  const o: string[] = [];
  secs.forEach((s) => {
    const k = s.indexOf("-") > 0 ? s.split("-")[0] : "";
    if (!g[k]) {
      g[k] = [];
      o.push(k);
    }
    g[k].push(s);
  });
  return o.map((k) => g[k]);
}

export default function Batches() {
  const router = useRouter();
  const { config } = useSiteConfig();
  useTrackVisit();
  const { departments } = useDepartments();
  const [selected, setSelected] = useState<string | null>(null);
  const department = findDepartment(departments, selected);
  const isBba = department.id.toLowerCase() === "bba";
  const isLiveDept = isLiveDeptId(department.id);
  const { versionId, loading: fbVersionLoading } = useLiveVersionId(
    isBba || isLiveDept ? "" : department.id
  );
  const { directory: fbDirectory, loading: fbDirLoading } = useDirectory(
    isBba || isLiveDept ? null : versionId
  );
  const { classes: fbClasses } = useAllClasses(isBba || isLiveDept ? null : versionId);
  const {
    directory: bbaDirectory,
    classes: bbaClasses,
    loading: bbaLoading,
  } = useBbaClassDirectory({ enabled: isBba });
  const {
    directory: liveDirectory,
    loading: liveLoading,
  } = useDeptRoutineDirectory(department.id, { enabled: isLiveDept });

  const versionLoading = isBba ? bbaLoading : isLiveDept ? liveLoading : fbVersionLoading;
  const loading = isBba ? bbaLoading : isLiveDept ? liveLoading : fbDirLoading;
  const directory = isBba ? bbaDirectory : isLiveDept ? liveDirectory : fbDirectory;
  const classes = isBba ? bbaClasses : isLiveDept ? [] : fbClasses;
  const teachers = useMemo(() => collectTeachers(classes), [classes]);

  const [sectionQuery, setSectionQuery] = useState("");
  const [teacherQuery, setTeacherQuery] = useState("");

  const batches = useMemo(() => {
    return Object.keys(directory)
      .filter((batch) => batch.toUpperCase() !== "UNKNOWN")
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  }, [directory]);

  const parsedSection = useMemo(() => parseSearch(sectionQuery), [sectionQuery]);

  // Find exact section match if any
  const matchedTarget = useMemo(() => {
    if (!parsedSection || !parsedSection.b || !parsedSection.s) return null;
    const targetBatch = batches.find((b) => b.toUpperCase() === parsedSection.b);
    if (!targetBatch) return null;
    const secs = directory[targetBatch] || [];
    const targetSec = secs.find(
      (s) => s.toUpperCase() === parsedSection.s || s.toUpperCase().replace(/-/g, "") === parsedSection.s.replace(/-/g, "")
    );
    if (!targetSec) return null;
    return {
      batch: targetBatch,
      section: targetSec,
      url: `/routine/${department.id}/${targetBatch}/${targetSec.toLowerCase()}`,
    };
  }, [parsedSection, batches, directory, department.id]);

  // Filtered teachers
  const filteredTeachers = useMemo(() => {
    const s = teacherQuery.trim().toUpperCase();
    return teachers
      .filter((t) => {
        if (!s) return true;
        const init = (t.initials || "").toUpperCase();
        const name = (t.name || "").toUpperCase();
        return init.includes(s) || name.includes(s);
      })
      .sort((a, b) => (a.initials || "").localeCompare(b.initials || ""));
  }, [teachers, teacherQuery]);

  // Teachers grouped alphabetically
  const teacherLetterGroups = useMemo(() => {
    const map = new Map<string, typeof filteredTeachers>();
    filteredTeachers.forEach((t) => {
      const c = (t.initials || "").trim().charAt(0).toUpperCase() || "#";
      if (!map.has(c)) map.set(c, []);
      map.get(c)!.push(t);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredTeachers]);

  const isLoading = useMinLoadingTime(loading || versionLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* Hidden Inline SVG Icon Sprites matching the exact design */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden="true">
        <defs>
          <symbol id="layers" viewBox="0 0 24 24">
            <path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5" />
          </symbol>
          <symbol id="cols" viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="18" rx="1" />
            <rect x="14" y="3" width="7" height="18" rx="1" />
          </symbol>
          <symbol id="arr" viewBox="0 0 24 24">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </symbol>
          <symbol id="chev" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </symbol>
          <symbol id="search" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </symbol>
          <symbol id="user" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </symbol>
        </defs>
      </svg>

      <main id="top" className="flex-1 w-full pb-16">
        <div className="w">
          {/* Header */}
          <div className="bd-h">
            <div>
              <span className="bd-ey">
                <svg className="i">
                  <use href="#layers" />
                </svg>
                Batch directory
              </span>
              <h1>
                Batch <mark>directory</mark>
              </h1>
              <p className="bd-ld">Pick a department, then open your section routine.</p>
            </div>
            <Link className="bd-cb" href="/custom-routine">
              <svg className="i">
                <use href="#cols" />
              </svg>
              Build custom routine
              <svg className="i">
                <use href="#arr" />
              </svg>
            </Link>
          </div>

          {/* Department Select & Section Search */}
          <div className="bd-ct">
            <div className="bd-sel">
              <select
                id="bd"
                aria-label="Department"
                value={department.id}
                onChange={(e) => setSelected(e.target.value)}
              >
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {formatDeptName(dept)}
                  </option>
                ))}
              </select>
              <svg className="i">
                <use href="#chev" />
              </svg>
            </div>

            <label className="bd-sf">
              <svg className="i">
                <use href="#search" />
              </svg>
              <input
                id="bq"
                autoComplete="off"
                placeholder="Find your section, e.g. 48 K or 45 ST-A"
                aria-label="Find your section"
                value={sectionQuery}
                onChange={(e) => setSectionQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matchedTarget) {
                    e.preventDefault();
                    router.push(matchedTarget.url);
                  }
                }}
              />
            </label>
          </div>

          {/* Quick Jump Action Link */}
          {matchedTarget && (
            <Link className="bd-go on" id="go" href={matchedTarget.url}>
              Open Batch {matchedTarget.batch} · Section {matchedTarget.section}
              <svg className="i">
                <use href="#arr" />
              </svg>
            </Link>
          )}

          {/* Batches Grid */}
          <div className="bd-gr" id="gr">
            {batches.length === 0 ? (
              <div className="bd-em">
                <b>No batches published yet</b>
                {config.messages.noRoutine || `Routines for ${formatDeptName(department)} will appear here once published.`}
              </div>
            ) : (
              batches.map((batch, idx) => {
                const secs = directory[batch] || [];
                const isHit = parsedSection && batch.toUpperCase() === parsedSection.b;
                const dim = parsedSection && parsedSection.b && !isHit;
                const hitS = isHit && parsedSection.s ? matchedTarget?.section : null;
                const isLatest = idx === 1 || (batches[0] !== "UC" && idx === 0);
                const sectionRows = groupSections(secs);

                return (
                  <article key={batch} className={`bd-c ${dim ? "dim" : ""}`}>
                    <div className="bd-ch">
                      <div>
                        <small>Batch</small>
                        <b>
                          {batch}
                          {isLatest && <span className="bd-lt">Latest</span>}
                        </b>
                      </div>
                      <span className="bd-n">
                        {secs.length} section{secs.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {sectionRows.map((row, rIdx) => (
                      <div key={rIdx} className="bd-rw">
                        {row.map((sec) => (
                          <Link
                            key={sec}
                            className={`bd-s ${isHit && hitS === sec ? "hit" : ""}`}
                            href={`/routine/${department.id}/${batch}/${sec.toLowerCase()}`}
                          >
                            {sec}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </article>
                );
              })
            )}
          </div>

          {/* Teacher Routines Section */}
          {teachers.length > 0 && (
            <div className="bd-t">
              <div className="bd-th">
                <div>
                  <h2>
                    <svg className="i">
                      <use href="#user" />
                    </svg>
                    Teacher routines
                  </h2>
                  <p>Tap an initial to see that teacher&rsquo;s full weekly schedule.</p>
                </div>
                <label className="bd-sf bd-tf">
                  <svg className="i">
                    <use href="#search" />
                  </svg>
                  <input
                    id="tq"
                    autoComplete="off"
                    placeholder="Search initials"
                    aria-label="Search teacher initials"
                    value={teacherQuery}
                    onChange={(e) => setTeacherQuery(e.target.value)}
                  />
                </label>
              </div>

              <div id="tl">
                {teacherLetterGroups.length === 0 ? (
                  <div className="bd-em" style={{ marginTop: 26 }}>
                    <b>No teacher found</b>
                    Try a different initial.
                  </div>
                ) : (
                  teacherLetterGroups.map(([letter, groupList]) => (
                    <div key={letter}>
                      <div className="bd-lg">
                        <b>{letter}</b>
                        <i />
                        <span>{groupList.length}</span>
                      </div>
                      <div className="bd-rw" style={{ marginTop: 0 }}>
                        {groupList.map((t) => (
                          <Link
                            key={t.key}
                            className="bd-ti"
                            href={`/teacher/${department.id}/${t.key}`}
                            title={t.name}
                          >
                            {t.initials}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Academic Scheduling Architecture Guide */}
          <div className="bd-gd">
            <small>Academic scheduling architecture</small>
            <h2>Understanding DIU batch &amp; section organization</h2>
            <p className="l2">
              A comprehensive reference on how academic departments at Daffodil International University partition cohorts, assign room numbers, and coordinate weekly schedules.
            </p>
            <div className="bd-g3">
              <div>
                <span>01</span>
                <h3>Batch &amp; section partitioning</h3>
                <p>
                  Undergraduate cohorts are indexed by admission batch numbers (e.g., 48, 49, 52, 60). Within each batch, students are divided into sections (e.g., A, B, C, D, E) to keep class sizes optimized between 35 and 45 students per lecture.
                </p>
              </div>
              <div>
                <span>02</span>
                <h3>Theory vs. lab alignments</h3>
                <p>
                  Standard theory courses run for 1 hour and 30 minutes per class, meeting twice a week. Practical laboratory courses run in continuous 3-hour blocks once a week in designated computing or electronics laboratories.
                </p>
              </div>
              <div>
                <span>03</span>
                <h3>Conflict resolution &amp; CR verification</h3>
                <p>
                  When room maintenance or faculty substitutions occur, Class Representatives (CRs) coordinate directly with departmental routine committees. DIUSync&rsquo;s deterministic parser automatically verifies conflict-free room schedules.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
