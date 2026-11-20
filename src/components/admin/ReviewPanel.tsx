"use client";

import { useMemo, useState } from "react";
import { ref as dbRef, set } from "firebase/database";
import { toast } from "sonner";
import {
  Check,
  X,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { dbWrite, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { findDepartment, formatDeptName } from "@/lib/departments";
import {
  computeExamEndsAt,
  detectConflicts,
  draftToVersionPayload,
  toDateTimeLocal,
  type Draft,
  type DraftClass,
} from "@/lib/routine-build";
import type { ExamTerm, ParseReport, RoutineType } from "@/lib/types";

const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

export function ReviewPanel({
  draft,
  documentId,
  userLabel,
  onPublished,
  onDiscard,
}: {
  draft: Draft | null;
  documentId: string | null;
  userLabel: string;
  onPublished: () => void;
  onDiscard: () => void;
}) {
  const [classes, setClasses] = useState<DraftClass[]>(draft?.classes ?? []);
  const [semester, setSemester] = useState(draft?.semester ?? "Fall 2026");
  const [academicYear, setAcademicYear] = useState(draft?.academicYear ?? "2026");
  const [effectiveFrom, setEffectiveFrom] = useState(draft?.effectiveFrom ?? "");
  const { departments } = useDepartments();
  const [departmentId, setDepartmentId] = useState<string | null>(
    draft?.departmentId ?? null
  );
  const department = findDepartment(departments, departmentId);
  const [routineType, setRoutineType] = useState<RoutineType>(
    draft?.routineType ?? "class"
  );
  const [examTerm, setExamTerm] = useState<ExamTerm>(draft?.examTerm ?? "mid");
  const [examEndsAt, setExamEndsAt] = useState(() =>
    toDateTimeLocal(computeExamEndsAt(draft?.classes ?? []))
  );
  const [activate, setActivate] = useState(true);
  const [busy, setBusy] = useState(false);

  // Tab filter: 'all' | 'review' | 'approved' | 'rejected'
  const [tabFilter, setTabFilter] = useState<"all" | "review" | "approved" | "rejected">(
    "all"
  );
  const [batchFilter, setBatchFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [shownCount, setShownCount] = useState(20);

  // Discard confirmation state
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [discardTimer, setDiscardTimer] = useState<NodeJS.Timeout | null>(null);

  // Conflict detection
  const conflictsMap = useMemo(() => {
    const conflicts = detectConflicts(classes, routineType);
    const map: Record<string, boolean> = {};
    for (const c of conflicts) {
      if (c.a?.id) map[c.a.id] = true;
      if (c.b?.id) map[c.b.id] = true;
    }
    return map;
  }, [classes, routineType]);

  // Derived batches & sections
  const batchOptions = useMemo(() => {
    const list: (string | number)[] = [];
    classes.forEach((c) => {
      if (c.batch && !list.includes(c.batch)) list.push(c.batch);
    });
    return list.sort((a, b) => Number(a) - Number(b));
  }, [classes]);

  const sectionOptions = useMemo(() => {
    const list: string[] = [];
    classes.forEach((c) => {
      if (
        (!batchFilter || String(c.batch) === batchFilter) &&
        c.section &&
        !list.includes(c.section)
      ) {
        list.push(c.section);
      }
    });
    return list.sort();
  }, [classes, batchFilter]);

  // Filtered rows
  const visibleClasses = useMemo(() => {
    return classes.filter((r) => {
      const st = r.status === "pending" ? "review" : r.status;
      const matchTab = tabFilter === "all" || st === tabFilter;
      const matchBatch = !batchFilter || String(r.batch) === batchFilter;
      const matchSection = !sectionFilter || String(r.section) === sectionFilter;
      return matchTab && matchBatch && matchSection;
    });
  }, [classes, tabFilter, batchFilter, sectionFilter]);

  if (!draft) {
    return (
      <>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Routine review</h1>
        <p className="diu-doc-lead">Extraction results appear here after an upload.</p>
        <section className="diu-card" style={{ marginTop: 28 }}>
          <div className="diu-doc-em">
            <b>No routine waiting for review</b>
            Upload an official routine document from the Documents panel to start.
          </div>
        </section>
      </>
    );
  }

  // Statistics
  const totalClasses = classes.length;
  const approvedCount = classes.filter((r) => r.status === "approved").length;
  const rejectedCount = classes.filter((r) => r.status === "rejected").length;
  const needsReviewCount = totalClasses - approvedCount - rejectedCount;
  const reviewedCount = approvedCount + rejectedCount;

  // Source coverage metrics
  const parseReport = draft.parseReport as ParseReport | null | undefined;
  const unparsedCount = classes.filter(
    (r) => !(r.courseCode && r.day && r.startTime && r.endTime)
  ).length;
  const parsedCount = totalClasses - unparsedCount;
  const noFacultyCount = classes.filter((r) => !r.facultyCode && !r.teacherInitials).length;
  const noRoomCount = classes.filter((r) => !r.room).length;
  const noTimeCount = classes.filter((r) => !r.startTime || !r.endTime).length;
  const conflictsCount = Object.keys(conflictsMap).length;

  const coveragePct =
    parseReport?.source_coverage != null
      ? parseReport.source_coverage
      : totalClasses > 0
      ? Math.round((parsedCount / totalClasses) * 100)
      : 100;

  // Ring stroke dash offset (circumference = 276.5)
  const ringDashoffset = 276.5 * (1 - coveragePct / 100);

  const approvedPct = totalClasses > 0 ? (approvedCount / totalClasses) * 100 : 0;
  const rejectedPct = totalClasses > 0 ? (rejectedCount / totalClasses) * 100 : 0;

  const update = (id: string, patch: Partial<DraftClass>) => {
    setClasses((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry))
    );
  };

  const handleDiscardClick = () => {
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      if (discardTimer) clearTimeout(discardTimer);
      const timer = setTimeout(() => {
        setConfirmDiscard(false);
      }, 3000);
      setDiscardTimer(timer);
      return;
    }

    if (discardTimer) clearTimeout(discardTimer);
    setConfirmDiscard(false);
    onDiscard();
  };

  const publish = async () => {
    const approved = classes.filter((entry) => entry.status === "approved");
    if (approved.length === 0) {
      toast.error("Nothing to publish — approve at least one class.");
      return;
    }
    setBusy(true);
    try {
      const slug = `${(semester || "routine")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")}-${Date.now().toString(36)}`;
      const endsAt = examEndsAt ? new Date(examEndsAt).getTime() : null;
      const safeEndsAt = endsAt && !isNaN(endsAt) ? endsAt : null;
      const deptId = department?.id || departmentId || "swe";
      const deptName = department?.name || "Software Engineering";

      const rawMetadata = {
        id: slug,
        semester: semester || "Unspecified",
        academicYear: academicYear || "",
        uploadedAt: Date.now(),
        uploadedBy: userLabel || "Admin",
        sourceDocument: documentId || null,
        status: "published",
        isActive: activate,
        department: deptId,
        departmentName: deptName,
        effectiveFrom: effectiveFrom || "",
        routineType,
        examTerm: routineType === "exam" ? examTerm : null,
        examEndsAt: routineType === "exam" ? safeEndsAt : null,
        batchCount: new Set(approved.map((c) => c.batch)).size,
        sectionCount: new Set(approved.map((c) => `${c.batch}-${c.section}`)).size,
      };

      const cleanMetadata = Object.fromEntries(
        Object.entries(rawMetadata).filter(([, v]) => v !== undefined)
      );

      await set(dbRef(db, `routines/versions/${slug}`), {
        metadata: cleanMetadata,
        batches: draftToVersionPayload(approved),
      });

      if (activate) {
        if (routineType === "exam") {
          await dbWrite.setActiveExamVersion(slug, deptId);
        } else {
          await dbWrite.setActiveVersion(slug, deptId);
        }
      }

      if (documentId) {
        await dbWrite.saveDocument(documentId, {
          status: "published",
          routineVersionId: slug,
        });
        await dbWrite.deleteDraft(documentId).catch(() => undefined);
      }

      toast.success(
        `Published ${approved.length} classes as a new routine version${
          activate ? " and made it live" : ""
        }.`
      );
      onPublished();
    } catch (error: any) {
      console.error("Save routine version error:", error);
      toast.error(
        error?.message ||
          getFriendlyErrorMessage(
            error,
            "Could not save the routine version. Please try again."
          )
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="diu-rev-rh">
        <div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Routine review</h1>
          <p className="diu-doc-lead">
            {totalClasses} classes extracted. Nothing is saved until you publish.
          </p>
        </div>
      </div>

      {/* Sticky Action Bar (1:1 Reference) */}
      <div className="diu-rev-ab">
        <div className="diu-rev-pr">
          <small>
            <span>
              <b>{reviewedCount}</b> of <b>{totalClasses}</b> reviewed
            </span>
            <span>
              {approvedCount} approved
              {rejectedCount > 0 ? ` · ${rejectedCount} rejected` : ""}
            </span>
          </small>
          <div className="diu-rev-pb">
            <i className="a" style={{ width: `${approvedPct}%` }} />
            <i className="r" style={{ width: `${rejectedPct}%` }} />
          </div>
        </div>

        <div className="diu-rev-abtn">
          <button
            className={`diu-bt ${confirmDiscard ? "cf" : ""}`}
            onClick={handleDiscardClick}
          >
            {confirmDiscard ? "Discard everything?" : "Discard"}
          </button>
          <button
            className="diu-bt p"
            disabled={busy || approvedCount === 0}
            onClick={() => void publish()}
          >
            {busy
              ? "Publishing…"
              : approvedCount > 0
              ? `Publish ${approvedCount} class${approvedCount > 1 ? "es" : ""}`
              : "Publish"}
          </button>
        </div>
      </div>

      {/* Source Coverage Card (1:1 Reference) */}
      <section className="diu-card">
        <div className="diu-rev-cov">
          <div className="diu-rev-cvh">
            <div className="diu-rev-ring">
              <svg viewBox="0 0 100 100">
                <circle className="t" cx="50" cy="50" r="44" />
                <circle
                  className="v"
                  cx="50"
                  cy="50"
                  r="44"
                  style={{ strokeDashoffset: ringDashoffset }}
                />
              </svg>
              <b>{coveragePct}%</b>
            </div>
            <div>
              <h2>Source coverage</h2>
              <p>How much of the document was read cleanly.</p>
            </div>
          </div>

          <div className="diu-rev-tiles">
            <div className="diu-rev-tl2">
              <b>{totalClasses}</b>
              <small>Total cells</small>
            </div>
            <div className="diu-rev-tl2">
              <b>{parsedCount}</b>
              <small>Parsed</small>
            </div>
            <div className={`diu-rev-tl2 ${unparsedCount > 0 ? "bad" : ""}`}>
              <b>{unparsedCount}</b>
              <small>Unparsed</small>
            </div>
            <div className={`diu-rev-tl2 ${noFacultyCount > 0 ? "bad" : ""}`}>
              <b>{noFacultyCount}</b>
              <small>No faculty</small>
            </div>
            <div className={`diu-rev-tl2 ${noRoomCount > 0 ? "bad" : ""}`}>
              <b>{noRoomCount}</b>
              <small>No room</small>
            </div>
            <div className={`diu-rev-tl2 ${noTimeCount > 0 ? "bad" : ""}`}>
              <b>{noTimeCount}</b>
              <small>No time</small>
            </div>
            <div className={`diu-rev-tl2 ${conflictsCount > 0 ? "bad" : ""}`}>
              <b>{conflictsCount}</b>
              <small>Conflicts</small>
            </div>
          </div>
        </div>
      </section>

      {/* Metadata Form Card (1:1 Reference) */}
      <section className="diu-card">
        <div className="diu-rev-mf">
          <div className="diu-rev-fg">
            <label htmlFor="rev-dp">Department</label>
            <div className="diu-rev-sw">
              <select
                className="diu-rev-sl"
                id="rev-dp"
                value={department.id}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {formatDeptName(d)}
                  </option>
                ))}
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>

          <div className="diu-rev-fg">
            <label htmlFor="rev-sem">Semester</label>
            <input
              className="diu-rev-in"
              id="rev-sem"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              placeholder="Fall 2026"
            />
          </div>

          <div className="diu-rev-fg">
            <label htmlFor="rev-yr">Academic year</label>
            <input
              className="diu-rev-in"
              id="rev-yr"
              inputMode="numeric"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="2026"
            />
          </div>

          <div className="diu-rev-fg">
            <label htmlFor="rev-ef">Effective from</label>
            <input
              className="diu-rev-in"
              id="rev-ef"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
              placeholder="9 September 2026"
            />
          </div>

          <div className="diu-rev-fg">
            <label htmlFor="rev-rt">Routine type</label>
            <div className="diu-rev-sw">
              <select
                className="diu-rev-sl"
                id="rev-rt"
                value={routineType}
                onChange={(e) => setRoutineType(e.target.value as RoutineType)}
              >
                <option value="class">Class routine</option>
                <option value="exam">Exam routine</option>
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>

          {routineType === "exam" ? (
            <>
              <div className="diu-rev-fg">
                <label htmlFor="rev-exm">Exam term</label>
                <div className="diu-rev-sw">
                  <select
                    className="diu-rev-sl"
                    id="rev-exm"
                    value={examTerm}
                    onChange={(e) => setExamTerm(e.target.value as ExamTerm)}
                  >
                    <option value="mid">Mid exam</option>
                    <option value="final">Final exam</option>
                  </select>
                  <ChevronDown className="diu-admin-i" />
                </div>
              </div>

              <div className="diu-rev-fg">
                <label htmlFor="rev-ends">Last exam ends</label>
                <input
                  type="datetime-local"
                  className="diu-rev-in"
                  id="rev-ends"
                  value={examEndsAt}
                  onChange={(e) => setExamEndsAt(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="diu-rev-fg" style={{ gridColumn: "span 2" }}>
              <label>&nbsp;</label>
              <label className="diu-rev-tg">
                <input
                  type="checkbox"
                  checked={activate}
                  onChange={(e) => setActivate(e.target.checked)}
                />
                <i />
                Make this version live
              </label>
            </div>
          )}

          {routineType === "exam" && (
            <div className="diu-rev-fg">
              <label>&nbsp;</label>
              <label className="diu-rev-tg">
                <input
                  type="checkbox"
                  checked={activate}
                  onChange={(e) => setActivate(e.target.checked)}
                />
                <i />
                Make this version live
              </label>
            </div>
          )}
        </div>
      </section>

      {/* Filter Tabs & Quick Actions Card (1:1 Reference) */}
      <section className="diu-card">
        <div className="diu-rev-tabs" role="group" aria-label="Review status">
          <button
            aria-pressed={tabFilter === "all"}
            onClick={() => {
              setTabFilter("all");
              setShownCount(20);
            }}
          >
            All<em>{totalClasses}</em>
          </button>
          <button
            aria-pressed={tabFilter === "review"}
            onClick={() => {
              setTabFilter("review");
              setShownCount(20);
            }}
          >
            Needs review<em>{needsReviewCount}</em>
          </button>
          <button
            aria-pressed={tabFilter === "approved"}
            onClick={() => {
              setTabFilter("approved");
              setShownCount(20);
            }}
          >
            Approved<em>{approvedCount}</em>
          </button>
          <button
            aria-pressed={tabFilter === "rejected"}
            onClick={() => {
              setTabFilter("rejected");
              setShownCount(20);
            }}
          >
            Rejected<em>{rejectedCount}</em>
          </button>
        </div>

        <div className="diu-rev-fl2">
          <div className="diu-rev-fg">
            <label htmlFor="rev-fb">Batch</label>
            <div className="diu-rev-sw">
              <select
                className="diu-rev-sl"
                id="rev-fb"
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setSectionFilter("");
                  setShownCount(20);
                }}
              >
                <option value="">All batches</option>
                {batchOptions.map((b) => (
                  <option key={b} value={String(b)}>
                    Batch {b}
                  </option>
                ))}
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>

          <div className="diu-rev-fg">
            <label htmlFor="rev-fs">Section</label>
            <div className="diu-rev-sw">
              <select
                className="diu-rev-sl"
                id="rev-fs"
                value={sectionFilter}
                onChange={(e) => {
                  setSectionFilter(e.target.value);
                  setShownCount(20);
                }}
              >
                <option value="">All sections</option>
                {sectionOptions.map((s) => (
                  <option key={s} value={s}>
                    Section {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>
        </div>

        <div className="diu-rev-bar2">
          <button
            className="diu-bt"
            onClick={() => {
              setClasses((prev) =>
                prev.map((entry) =>
                  visibleClasses.some((item) => item.id === entry.id)
                    ? { ...entry, status: "approved" }
                    : entry
                )
              );
              toast.success(`${visibleClasses.length} classes approved`);
            }}
          >
            <Check className="diu-admin-i" /> Approve all shown
          </button>

          <button
            className="diu-bt"
            onClick={() => {
              setClasses((prev) =>
                prev.map((entry) =>
                  visibleClasses.some((item) => item.id === entry.id)
                    ? { ...entry, status: "pending" }
                    : entry
                )
              );
              toast.success(`${visibleClasses.length} classes reset to review`);
            }}
          >
            <RotateCcw className="diu-admin-i" /> Reset shown to review
          </button>

          <small>
            Showing {Math.min(shownCount, visibleClasses.length)} of {visibleClasses.length} classes.
          </small>
        </div>
      </section>

      {/* Class Cards List (1:1 Reference) */}
      <div id="list">
        {visibleClasses.length === 0 ? (
          <div className="diu-card">
            <div className="diu-doc-em">
              <b>Nothing here</b>
              No classes match these filters.
            </div>
          </div>
        ) : (
          visibleClasses.slice(0, shownCount).map((entry) => {
            const isApproved = entry.status === "approved";
            const isRejected = entry.status === "rejected";
            const isConflict = conflictsMap[entry.id];

            const cardClass = isApproved
              ? "diu-rev-cc ap"
              : isRejected
              ? "diu-rev-cc rj"
              : "diu-rev-cc";

            const statusPill = isApproved ? (
              <span className="diu-doc-pl ok">Approved</span>
            ) : isRejected ? (
              <span className="diu-doc-pl bd">Rejected</span>
            ) : (
              <span className="diu-doc-pl">Needs review</span>
            );

            const facultyVal =
              (entry as any).facultyCode ?? entry.teacherInitials ?? entry.teacher ?? "";

            return (
              <article key={entry.id} className={cardClass}>
                <div className="diu-rev-chd">
                  <h3>
                    Batch {entry.batch} — Section {entry.section}
                    {entry.labSection ? ` (lab ${entry.section}${entry.labSection})` : ""}
                  </h3>
                  <span className="sm">
                    {entry.day || "no day"} ·{" "}
                    {entry.startTime && entry.endTime
                      ? `${entry.startTime}–${entry.endTime}`
                      : "no time"}{" "}
                    · {entry.room || "no room"}
                  </span>

                  {/* Warning Flags */}
                  {!facultyVal && <span className="diu-doc-pl wn">No faculty</span>}
                  {!entry.room && <span className="diu-doc-pl wn">No room</span>}
                  {(!entry.startTime || !entry.endTime) && (
                    <span className="diu-doc-pl wn">No time</span>
                  )}
                  {isConflict && <span className="diu-doc-pl bd">Conflict</span>}

                  {statusPill}
                </div>

                {/* Edit Form Grid */}
                <div className="diu-rev-ff">
                  <div>
                    <label>Day</label>
                    <select
                      className="diu-rev-in"
                      value={String(entry.day ?? "Saturday")}
                      onChange={(e) => update(entry.id, { day: e.target.value })}
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Start time</label>
                    <input
                      className={`diu-rev-in ${!entry.startTime ? "mi" : ""}`}
                      type="time"
                      value={entry.startTime ?? ""}
                      onChange={(e) => update(entry.id, { startTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label>End time</label>
                    <input
                      className={`diu-rev-in ${!entry.endTime ? "mi" : ""}`}
                      type="time"
                      value={entry.endTime ?? ""}
                      onChange={(e) => update(entry.id, { endTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label>Room (class col.)</label>
                    <input
                      className={`diu-rev-in ${!entry.room ? "mi" : ""}`}
                      type="text"
                      value={entry.room ?? ""}
                      onChange={(e) => update(entry.id, { room: e.target.value })}
                    />
                  </div>

                  <div>
                    <label>Course code</label>
                    <input
                      className={`diu-rev-in ${!entry.courseCode ? "mi" : ""}`}
                      type="text"
                      value={entry.courseCode ?? ""}
                      onChange={(e) => update(entry.id, { courseCode: e.target.value })}
                    />
                  </div>

                  <div>
                    <label>Course name</label>
                    <input
                      className="diu-rev-in"
                      type="text"
                      value={entry.courseName ?? ""}
                      onChange={(e) => update(entry.id, { courseName: e.target.value })}
                    />
                  </div>

                  <div>
                    <label>Faculty code (teacher col.)</label>
                    <input
                      className={`diu-rev-in ${!facultyVal ? "mi" : ""}`}
                      type="text"
                      value={facultyVal}
                      onChange={(e) =>
                        update(entry.id, {
                          teacher: null,
                          teacherInitials: e.target.value,
                          facultyCode: e.target.value,
                        } as any)
                      }
                    />
                  </div>

                  <div>
                    <label>Lab section</label>
                    <input
                      className="diu-rev-in"
                      type="text"
                      value={entry.labSection ?? ""}
                      onChange={(e) =>
                        update(entry.id, {
                          labSection: e.target.value.trim().toUpperCase() || null,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Source debug expandable view */}
                {(entry as any).raw && (
                  <details className="diu-rev-dbg">
                    <summary>Source debug (raw → parsed)</summary>
                    <pre>
                      {(entry as any).raw?.course || (entry as any).raw?.class || (entry as any).raw?.teacher
                        ? `Class: ${(entry as any).raw?.class ?? "—"} | Course: ${(entry as any).raw?.course ?? "—"} | Teacher: ${(entry as any).raw?.teacher ?? "—"}`
                        : typeof (entry as any).raw === "string"
                        ? (entry as any).raw
                        : JSON.stringify((entry as any).raw)}
                      {"\n"}→{" "}
                      {[
                        entry.courseCode,
                        facultyVal,
                        entry.room,
                        entry.day,
                        `${entry.startTime}-${entry.endTime}`,
                      ].join(" | ")}
                    </pre>
                  </details>
                )}

                {/* Decision Buttons */}
                <div className="diu-rev-dec">
                  <button
                    className="a"
                    aria-pressed={isApproved}
                    onClick={() =>
                      update(entry.id, {
                        status: isApproved ? "pending" : "approved",
                      })
                    }
                  >
                    <Check className="diu-admin-i" />
                    Approve
                  </button>

                  <button
                    className="r"
                    aria-pressed={isRejected}
                    onClick={() =>
                      update(entry.id, {
                        status: isRejected ? "pending" : "rejected",
                      })
                    }
                  >
                    <X className="diu-admin-i" />
                    Reject
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Show more button if pagination exceeds */}
      {visibleClasses.length > shownCount && (
        <button
          className="diu-bt diu-rev-mr"
          onClick={() => setShownCount((prev) => prev + 20)}
        >
          Show {Math.min(20, visibleClasses.length - shownCount)} more
        </button>
      )}
    </>
  );
}
