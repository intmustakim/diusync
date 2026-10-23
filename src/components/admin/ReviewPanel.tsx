import { useMemo, useState } from "react";
import { ref as dbRef, set } from "firebase/database";
import { toast } from "sonner";
import { AlertTriangle, Check, X } from "lucide-react";
import { db } from "@/lib/firebase";
import { dbWrite, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { findDepartment, formatDeptName } from "@/lib/departments";
import {
  computeExamEndsAt,
  confidenceLabel,
  detectConflicts,
  draftToVersionPayload,
  toDateTimeLocal,
  type Draft,
  type DraftClass,
} from "@/lib/routine-build";
import { formatTime } from "@/lib/normalize";
import type { ClassEntry, ExamTerm, ParseReport, RoutineType } from "@/lib/types";
import { RoutineGrid } from "@/components/RoutineGrid";
import { AdminButton, Card, Field, Panel } from "./ui";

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
  const [semester, setSemester] = useState(draft?.semester ?? "");
  const [academicYear, setAcademicYear] = useState(draft?.academicYear ?? "");
  const [effectiveFrom, setEffectiveFrom] = useState(draft?.effectiveFrom ?? "");
  const { departments } = useDepartments();
  const [departmentId, setDepartmentId] = useState<string | null>(
    draft?.departmentId ?? null,
  );
  const department = findDepartment(departments, departmentId);
  const [routineType, setRoutineType] = useState<RoutineType>(
    draft?.routineType ?? "class",
  );
  const [examTerm, setExamTerm] = useState<ExamTerm>(draft?.examTerm ?? "mid");
  const [examEndsAt, setExamEndsAt] = useState(() =>
    toDateTimeLocal(computeExamEndsAt(draft?.classes ?? [])),
  );
  const [activate, setActivate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">(
    "all",
  );
  const [batchFilter, setBatchFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [showPreview, setShowPreview] = useState(true);

  const conflicts = useMemo(
    () => detectConflicts(classes, routineType),
    [classes, routineType],
  );

  const batchOptions = useMemo(
    () =>
      [...new Set(classes.map((entry) => String(entry.batch ?? "")).filter(Boolean))].sort(
        (a, b) => Number(a) - Number(b),
      ),
    [classes],
  );
  const sectionOptions = useMemo(
    () =>
      [
        ...new Set(
          classes
            .filter((entry) => batchFilter === "all" || String(entry.batch) === batchFilter)
            .map((entry) => String(entry.section ?? ""))
            .filter(Boolean),
        ),
      ].sort(),
    [classes, batchFilter],
  );

  const inFilter = (entry: DraftClass) =>
    (batchFilter === "all" || String(entry.batch) === batchFilter) &&
    (sectionFilter === "all" || String(entry.section) === sectionFilter);

  const visible = classes.filter(
    (entry) => (filter === "all" ? true : entry.status === filter) && inFilter(entry),
  );

  /** What this batch+section looks like to a student, minus rejected rows. */
  const previewClasses: ClassEntry[] = classes
    .filter((entry) => inFilter(entry) && entry.status !== "rejected")
    .map((entry) => ({ ...entry, day: entry.day as ClassEntry["day"] }));

  if (!draft) {
    return (
      <Panel title="AI Review" description="Extraction results appear here after an upload.">
        <Card>
          <p className="text-sm text-muted-foreground">
            No extraction is waiting for review. Upload a routine document to start.
          </p>
        </Card>
      </Panel>
    );
  }

  const update = (id: string, patch: Partial<DraftClass>) =>
    setClasses((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    );

  const publish = async () => {
    const approved = classes.filter((entry) => entry.status !== "rejected");
    if (approved.length === 0) {
      toast.error("Nothing to publish — every class was rejected.");
      return;
    }
    setBusy(true);
    try {
      const slug = `${(semester || "routine").toLowerCase().replace(/[^a-z0-9_-]/g, "-")}-${Date.now().toString(36)}`;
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
        `Published ${approved.length} classes as a new routine version${activate ? " and made it live" : ""}.`,
      );
      onPublished();
    } catch (error: any) {
      console.error("Save routine version error:", error);
      toast.error(
        error?.message || getFriendlyErrorMessage(error, "Could not save the routine version. Please try again.")
      );
    } finally {
      setBusy(false);
    }
  };

  const parseReport = draft.parseReport as ParseReport | null | undefined;
  const coverageOk = !parseReport || parseReport.source_coverage >= 95;

  return (
    <Panel
      title="Routine Review"
      description={`${classes.length} classes extracted. Nothing is saved until you publish.`}
      actions={
        <div className="flex gap-2">
          <AdminButton variant="ghost" onClick={onDiscard}>
            Discard
          </AdminButton>
          <AdminButton onClick={() => void publish()} disabled={busy}>
            {busy ? "Publishing..." : "Publish as new version"}
          </AdminButton>
        </div>
      }
    >
      {/* ── Validation Dashboard ─────────────────────────────────────────── */}
      {parseReport && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold">Source Coverage</h2>
            <span
              className={`ml-auto rounded-full px-3 py-0.5 text-xs font-bold ${
                parseReport.source_coverage >= 95
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              }`}
            >
              {parseReport.source_coverage}%
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {[
              { label: "Total cells", value: parseReport.total_course_cells, tone: "" },
              { label: "Parsed", value: parseReport.parsed, tone: "text-success" },
              { label: "Unparsed", value: parseReport.unparsed, tone: parseReport.unparsed > 0 ? "text-warning" : "" },
              { label: "No faculty", value: parseReport.missing_faculty, tone: parseReport.missing_faculty > 0 ? "text-warning" : "" },
              { label: "No room", value: parseReport.missing_room, tone: parseReport.missing_room > 0 ? "text-warning" : "" },
              { label: "No time", value: parseReport.missing_time, tone: parseReport.missing_time > 0 ? "text-warning" : "" },
              { label: "Conflicts", value: parseReport.conflicts, tone: parseReport.conflicts > 0 ? "text-destructive" : "" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border bg-secondary/40 p-2 text-center">
                <p className="text-[10px] text-muted-foreground">{item.label}</p>
                <p className={`mt-0.5 text-base font-bold ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>
          {!coverageOk && (
            <p className="rounded-lg bg-destructive/10 p-2 text-xs font-semibold text-destructive">
              ⚠ Source coverage is below 95%. Review unparsed records before publishing.
              Publishing is blocked until coverage improves or you manually approve the records below.
            </p>
          )}
        </Card>
      )}

      <Card className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block text-sm">
          <span className="font-medium">Department</span>
          <select
            value={department.id}
            onChange={(event) => setDepartmentId(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          >
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {formatDeptName(item)}
              </option>
            ))}
          </select>
        </label>
        <Field label="Semester" value={semester} onChange={setSemester} placeholder="Fall 2026" />
        <Field
          label="Academic year"
          value={academicYear}
          onChange={setAcademicYear}
          placeholder="2026"
        />
        <Field
          label="Effective from"
          value={effectiveFrom}
          onChange={setEffectiveFrom}
          placeholder="9 September 2026"
        />
        <label className="block text-sm">
          <span className="font-medium">Routine type</span>
          <select
            value={routineType}
            onChange={(event) => setRoutineType(event.target.value as RoutineType)}
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="class">Class routine</option>
            <option value="exam">Exam routine</option>
          </select>
        </label>
        {routineType === "exam" ? (
          <>
            <label className="block text-sm">
              <span className="font-medium">Exam</span>
              <select
                value={examTerm}
                onChange={(event) => setExamTerm(event.target.value as ExamTerm)}
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="mid">Mid exam</option>
                <option value="final">Final exam</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="font-medium">Last exam ends</span>
              <input
                type="datetime-local"
                value={examEndsAt}
                onChange={(event) => setExamEndsAt(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <span className="mt-1 block text-xs text-muted-foreground">
                The class routine returns automatically after this moment.
              </span>
            </label>
          </>
        ) : null}
        <label className="flex items-end gap-2 text-sm">

          <input
            type="checkbox"
            checked={activate}
            onChange={(event) => setActivate(event.target.checked)}
            className="mb-2.5 h-4 w-4"
          />
          <span className="mb-2 font-medium">Make this version live</span>
        </label>
      </Card>

      {conflicts.length > 0 ? (
        <Card className="border-warning/60 bg-warning/10">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4 text-warning" />
            Schedule conflict detected ({conflicts.length})
          </h2>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {conflicts.slice(0, 12).map((conflict, index) => (
              <li key={index}>
                <span className="font-medium text-foreground">{conflict.reason}</span> —{" "}
                {conflict.label}: {formatTime(conflict.a.startTime)}–
                {conflict.a.endTime ? formatTime(conflict.a.endTime) : "+1h 30m"} {conflict.a.courseCode} overlaps{" "}
                {formatTime(conflict.b.startTime)}–{conflict.b.endTime ? formatTime(conflict.b.endTime) : "+1h 30m"}{" "}
                {conflict.b.courseCode}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Classes without an end time are cross-checked as 1 hour 30 minute slots.
          </p>
        </Card>
      ) : null}

      {draft.missingCodes && draft.missingCodes.length > 0 ? (
        <Card className="border-warning/60 bg-warning/10">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4 text-warning" />
            Courses printed in the document but not in the routine (
            {draft.missingCodes.length})
          </h2>
          <p className="mt-2 text-xs text-muted-foreground">
            {draft.missingCodes.slice(0, 40).join(", ")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Check these against the file — they may belong to another department or
            may need to be added by hand.
          </p>
        </Card>
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((option) => {
            const count =
              option === "all"
                ? classes.length
                : classes.filter((item) => item.status === option).length;
            const labels = {
              all: "All",
              pending: "Needs review",
              approved: "Approved",
              rejected: "Rejected",
            } as const;
            return (
              <AdminButton
                key={option}
                variant={filter === option ? "primary" : "ghost"}
                onClick={() => setFilter(option)}
              >
                {labels[option]} ({count})
              </AdminButton>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
          <div className="flex flex-col gap-2">
            <label htmlFor="review-batch" className="text-sm font-medium">
              Batch
            </label>
            <select
              id="review-batch"
              value={batchFilter}
              onChange={(event) => {
                setBatchFilter(event.target.value);
                setSectionFilter("all");
              }}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="all">All batches</option>
              {batchOptions.map((item) => (
                <option key={item} value={item}>
                  Batch {item}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="review-section" className="text-sm font-medium">
              Section
            </label>
            <select
              id="review-section"
              value={sectionFilter}
              onChange={(event) => setSectionFilter(event.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="all">All sections</option>
              {sectionOptions.map((item) => (
                <option key={item} value={item}>
                  Section {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminButton
            variant="ghost"
            onClick={() =>
              setClasses((prev) =>
                prev.map((entry) =>
                  visible.some((item) => item.id === entry.id)
                    ? { ...entry, status: "approved" }
                    : entry,
                ),
              )
            }
          >
            <Check className="h-4 w-4" /> Approve all shown
          </AdminButton>
          <AdminButton
            variant="ghost"
            onClick={() =>
              setClasses((prev) =>
                prev.map((entry) =>
                  visible.some((item) => item.id === entry.id)
                    ? { ...entry, status: "pending" }
                    : entry,
                ),
              )
            }
          >
            Reset shown to review
          </AdminButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Showing {visible.length} of {classes.length} classes.
        </p>
      </Card>

      <div className="space-y-3">
        {visible.map((entry) => {
          // Guard: confidence may be undefined (old drafts) or NaN
          const conf = typeof entry.confidence === 'number' && !isNaN(entry.confidence)
            ? entry.confidence
            : 1;
          const badge = confidenceLabel(conf);
          // For V2 deterministic parser records (confidence=1) skip the badge — not meaningful
          const showBadge = conf < 1;
          return (
            <Card
              key={entry.id}
              className={
                entry.status === "rejected"
                  ? "border-destructive/50 opacity-70"
                  : entry.status === "approved"
                    ? "border-success/50"
                    : ""
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">
                  Batch {entry.batch} &mdash; Section {entry.section}
                  {entry.labSection ? ` (lab ${entry.section}${entry.labSection})` : ""}
                </span>
                <span
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${
                    entry.status === "approved"
                      ? "bg-success/15 text-success"
                      : entry.status === "rejected"
                        ? "bg-destructive/15 text-destructive"
                        : "bg-warning/20 text-warning-foreground"
                  }`}
                >
                  {entry.status === "approved"
                    ? "Approved"
                    : entry.status === "rejected"
                      ? "Rejected"
                      : "Needs review"}
                </span>
                {showBadge && (
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-semibold ${
                      badge.tone === "success"
                        ? "bg-success/15 text-success"
                        : badge.tone === "warning"
                          ? "bg-warning/20 text-warning-foreground"
                          : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {badge.label} \u00b7 {Math.round(conf * 100)}%
                  </span>
                )}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <Field label="Day" value={String(entry.day ?? "")} onChange={(v) => update(entry.id, { day: v })} />
                <Field label="Start time" value={entry.startTime ?? ""} onChange={(v) => update(entry.id, { startTime: v })} />
                <Field label="End time" value={entry.endTime ?? ""} onChange={(v) => update(entry.id, { endTime: v })} />
                <Field label="Room (Class col.)" value={entry.room ?? ""} onChange={(v) => update(entry.id, { room: v })} />
                <Field label="Course code" value={entry.courseCode ?? ""} onChange={(v) => update(entry.id, { courseCode: v })} />
                <Field label="Course name" value={entry.courseName ?? ""} onChange={(v) => update(entry.id, { courseName: v })} />
                <Field
                  label="Faculty code (Teacher col.)"
                  value={(entry as DraftClass & { facultyCode?: string }).facultyCode ?? entry.teacherInitials ?? entry.teacher ?? ""}
                  onChange={(v) => update(entry.id, { teacher: null, teacherInitials: v, facultyCode: v } as Partial<DraftClass & { facultyCode?: string }>)}
                />
                <Field
                  label="Lab section"
                  value={entry.labSection ?? ""}
                  onChange={(v) =>
                    update(entry.id, {
                      labSection: v.trim().toUpperCase() || null,
                    })
                  }
                />
              </div>

              {/* Source debug — raw Excel values → parsed */}
              {(entry as DraftClass & { raw?: { class?: string; course?: string; teacher?: string } }).raw && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">
                    Source debug (raw → parsed)
                  </summary>
                  <div className="mt-2 grid gap-3 rounded-lg bg-secondary/30 p-3 text-xs sm:grid-cols-3">
                    <div>
                      <p className="font-semibold text-muted-foreground uppercase tracking-widest mb-1">SOURCE (Excel)</p>
                      <p><span className="text-muted-foreground">Class:</span> <span className="font-mono">{(entry as DraftClass & { raw?: any }).raw?.class ?? '—'}</span></p>
                      <p><span className="text-muted-foreground">Course:</span> <span className="font-mono">{(entry as DraftClass & { raw?: any }).raw?.course ?? '—'}</span></p>
                      <p><span className="text-muted-foreground">Teacher:</span> <span className="font-mono">{(entry as DraftClass & { raw?: any }).raw?.teacher ?? '—'}</span></p>
                    </div>
                    <div>
                      <p className="font-semibold text-muted-foreground uppercase tracking-widest mb-1">PARSED</p>
                      <p><span className="text-muted-foreground">Room:</span> <span className="font-mono">{entry.room ?? '—'}</span></p>
                      <p><span className="text-muted-foreground">Course:</span> <span className="font-mono">{entry.courseCode ?? '—'}</span></p>
                      <p><span className="text-muted-foreground">Batch:</span> <span className="font-mono">{entry.batch}</span></p>
                      <p><span className="text-muted-foreground">Major:</span> <span className="font-mono">{entry.major ?? '—'}</span></p>
                      <p><span className="text-muted-foreground">Section:</span> <span className="font-mono">{entry.section}</span></p>
                      {entry.labSection && <p><span className="text-muted-foreground">Lab:</span> <span className="font-mono">{entry.labSection}</span></p>}
                      <p><span className="text-muted-foreground">Faculty code:</span> <span className="font-mono">{(entry as DraftClass & { facultyCode?: string }).facultyCode ?? entry.teacherInitials ?? '—'}</span></p>
                    </div>
                    <div>
                      <p className="font-semibold text-muted-foreground uppercase tracking-widest mb-1">CELLS</p>
                      {[(entry as DraftClass & { source?: any }).source?.classCell, (entry as DraftClass & { source?: any }).source?.courseCell, (entry as DraftClass & { source?: any }).source?.teacherCell, (entry as DraftClass & { source?: any }).source?.timeHeaderCell]
                        .filter(Boolean)
                        .map((cell: string) => (
                          <p key={cell} className="font-mono">{cell}</p>
                        ))}
                    </div>
                  </div>
                </details>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <AdminButton
                  variant={entry.status === "approved" ? "primary" : "ghost"}
                  onClick={() =>
                    update(entry.id, {
                      status: entry.status === "approved" ? "pending" : "approved",
                    })
                  }
                >
                  <Check className="h-4 w-4" />{" "}
                  {entry.status === "approved" ? "Approved" : "Approve"}
                </AdminButton>
                <AdminButton
                  variant={entry.status === "rejected" ? "danger" : "ghost"}
                  onClick={() =>
                    update(entry.id, {
                      status: entry.status === "rejected" ? "pending" : "rejected",
                    })
                  }
                >
                  <X className="h-4 w-4" />{" "}
                  {entry.status === "rejected" ? "Rejected" : "Reject"}
                </AdminButton>
              </div>
            </Card>
          );
        })}
      </div>
    </Panel>
  );
}
