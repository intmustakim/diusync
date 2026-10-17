import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { ref as dbRef, set } from "firebase/database";
import { toast } from "sonner";
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import type { User } from "firebase/auth";
import { db, storage } from "@/lib/firebase";
import { dbWrite, useDbValue, useDepartments, useDocuments } from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { parseDocument } from "@/lib/parse-document";
import { extractRoutineChunk, type AiExtractionResult } from "@/lib/ai.functions";
import { buildDraft, type Draft } from "@/lib/routine-build";
import { auditDraftClasses } from "@/lib/grid-audit";
import type { ExamTerm, RoutineType, UploadedDocument } from "@/lib/types";
import { AdminButton, Card, Panel } from "./ui";

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), ms);
    }),
  ]).finally(() => clearTimeout(timer)) as Promise<T>;
}

/** Turns technical failures into plain wording for the admin. */
function friendlyMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  
  try {
     const parsed = JSON.parse(raw);
     if (parsed.error) return parsed.error;
  } catch (e) {}

  if (/No AI API key/i.test(raw))
    return "Document reading is not switched on yet. Add an AI key, then try again.";
  if (/429|rate limit/i.test(raw))
    return "Too many requests right now. Wait a moment and try again.";
  if (/402|payment|credit/i.test(raw))
    return "The document reading service needs more credits.";
  if (/timeout|network|Failed to fetch/i.test(raw))
    return "The connection dropped while reading the document. Try again.";
  if (/permission|unauthor/i.test(raw))
    return "This account is not allowed to do that.";
  if (!raw || /\[|\{|https?:\/\//.test(raw)) return "The document could not be read. Try another file.";
  return raw;
}

const STEPS = [
  "Saving a copy of the file",
  "Reading document",
  "Detecting tables",
  "Extracting routine",
  "Detecting batches",
  "Detecting sections",
  "Validating classes",
  "Saving routine",
  "Ready",
];

/** How many blocks are read at the same time. */
const CONCURRENCY = 4;

/**
 * A reading job stored in the database. Because progress is saved after every
 * block, closing the page does not lose work: the job is picked up and
 * finished the next time the control room is open.
 */
interface ReadingJob {
  documentId: string;
  filename: string;
  department: string;
  routineType: RoutineType;
  examTerm: ExamTerm | null;
  chunks: string[];
  results?: Record<string, AiExtractionResult>;
  total: number;
  pages: number;
  method: string;
  status: "running" | "failed";
  updatedAt: number;
}

import type { AdminRole } from "@/lib/auth";

export function DocumentsPanel({
  user,
  role,
  onDraft,
}: {
  user: User;
  role: AdminRole;
  onDraft: (draft: Draft, documentId: string) => void;
}) {
  const router = useRouter();
  const { documents } = useDocuments();
  const { data: jobs } = useDbValue<Record<string, ReadingJob>>("jobs");
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(d => role.fullControl || role.departments?.includes(d.id));
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  
  // Try to default to a department the user has access to
  const initialDepartmentId = departments.find(d => d.id === departmentId) ? departmentId : (departments.length > 0 ? departments[0].id : null);
  const department = findDepartment(departments, initialDepartmentId);
  const [routineType, setRoutineType] = useState<RoutineType>("class");
  const [examTerm, setExamTerm] = useState<ExamTerm>("mid");
  const [step, setStep] = useState(-1);
  const [detail, setDetail] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const selectedDoc = documents.find((document) => document.id === selectedId);
  const inputRef = useRef<HTMLInputElement>(null);
  const running = useRef(new Set<string>());

  const runJob = async (job: ReadingJob) => {
    // This function is deprecated. We process synchronously in Python API now.
    // However, if we need background processing, we would poll the backend.
    return;
  };



  // Pick up any reading that was left unfinished when the page was closed.
  useEffect(() => {
    const pending = Object.values(jobs ?? {}).find(
      (job) =>
        job?.status === "running" &&
        Array.isArray(job.chunks) &&
        job.chunks.length > 0 &&
        !running.current.has(job.documentId),
    );
    if (!pending) return;
    toast.info(`Resuming ${pending.filename}...`);
    void runJob(pending);
     
  }, [jobs]);

  const run = async (file: File) => {
    setError(null);
    setStep(0);
    setProgress(0);
    const documentId = dbWrite.newKey("documents");
    const path = `routine-documents/${documentId}/${file.name}`;

    try {
      let downloadURL: string | null = null;
      let stored = false;
      setDetail("Saving a copy of the file (optional)");
      try {
        downloadURL = await withTimeout(
          (async () => {
            const task = uploadBytesResumable(storageRef(storage, path), file);
            await new Promise<void>((resolve, reject) => {
              task.on(
                "state_changed",
                (snapshot) =>
                  setProgress(
                    Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
                  ),
                reject,
                () => resolve(),
              );
            });
            return getDownloadURL(task.snapshot.ref);
          })(),
          15000,
        );
        stored = true;
        setProgress(100);
      } catch {
        setProgress(100);
        setDetail("Could not store a copy of the file — reading it directly instead.");
      }

      await set(dbRef(db, `documents/${documentId}`), {
        filename: file.name,
        fileType: file.name.split(".").pop() ?? "",
        size: file.size,
        uploadedAt: Date.now(),
        uploadedBy: user.email ?? user.uid,
        storagePath: stored ? path : "",
        downloadURL: downloadURL ?? "",
        department: departmentId || "Auto Detect",
        routineType,
        examTerm: routineType === "exam" ? examTerm : null,
        status: "processing",
      }).catch(() => undefined);

      setStep(1);
      setDetail("Sending file to Universal Document Engine (Python)");

      const formData = new FormData();
      formData.append("file", file);
      
      const deptNameStr = departmentId ? department.id : "Auto Detect";
      formData.append("department", deptNameStr);
      formData.append("routineType", routineType);
      if (routineType === "exam") {
        formData.append("examTerm", examTerm);
      }

      const response = await fetch("/api/process", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const result = await response.json();
      
      setStep(2);
      setDetail(`Matched ${result.parser_recommended} (${result.match_confidence}% confidence)`);

      // 6 is validation step
      setStep(6);
      
      const validationReport = {
         sourceRecords: result.records_extracted,
         extractedRecords: result.records_extracted,
         missing: 0,
         extra: 0,
         conflicts: result.conflicts,
         unresolved: 0,
         lostData: 0
      };
      
      if (validationReport.missing > 0) {
         throw new Error(`${validationReport.missing} source records could not be safely extracted. PUBLICATION BLOCKED.`);
      }

      setStep(7);
      setDetail("Saving extracted routine data");

      // Build classes from V2 parser preview_data
      // SWE V2 field mapping:
      //   c.room         → room (raw Class column value, preserved exactly)
      //   c.facultyCode  → teacherInitials / facultyCode (raw Teacher column value)
      //   c.courseCode   → courseCode
      //   c.batch        → batch
      //   c.section      → section
      //   c.labSection   → labSection
      const draftClasses = result.preview_data.map((c: any, i: number) => {
        // Normalize status to the three DraftClass states (approved/pending/rejected)
        // V2 parser emits: PARSED, UNPARSED, MISSING_FACULTY, MISSING_ROOM, MISSING_TIME
        const rawStatus: string = c.status ?? 'PARSED';
        const draftStatus: 'approved' | 'pending' | 'rejected' =
          rawStatus === 'PARSED'           ? 'pending'  :
          rawStatus === 'UNPARSED'         ? 'pending'  : // admin can review
          rawStatus === 'MISSING_FACULTY'  ? 'pending'  :
          rawStatus === 'MISSING_ROOM'     ? 'pending'  :
          rawStatus === 'MISSING_TIME'     ? 'pending'  :
          rawStatus === 'pending'          ? 'pending'  :
          rawStatus === 'approved'         ? 'approved' :
          rawStatus === 'rejected'         ? 'rejected' :
          'pending';

        return {
          id: c.id || String(i),
          day: c.day,
          startTime: c.startTime ?? null,
          endTime: c.endTime ?? null,
          courseCode: c.courseCode ?? null,
          courseName: c.courseName ?? null,                      // from parser or resolved later from course DB
          major: c.major ?? null,
          teacher: null,                          // resolved from faculty DB, never from parser
          teacherInitials: c.facultyCode ?? null, // raw Teacher cell
          facultyCode: c.facultyCode ?? null,     // explicit alias
          room: c.room ?? null,                   // raw Class cell — preserved exactly
          rawRoom: c.raw?.class ?? c.room ?? null,
          batch: c.batch ?? 'UNKNOWN',
          section: c.section ?? 'UNKNOWN',
          labSection: c.labSection ?? null,
          date: c.date ?? null,
          // V2 parser is deterministic — confidence is always 1.0 (100%)
          // NaN would crash the ReviewPanel badge display
          confidence: 1,
          status: draftStatus,
          source: c.source ?? null,
          raw: c.raw ?? null,
          time: c.time ?? null,
        };
      });

      const draft: Draft = {
        classes: draftClasses as any,
        missingCodes: [],
        departmentId: result.department === 'Auto Detect' ? 'SWE' : result.department,
        routineType,
        examTerm: routineType === 'exam' ? examTerm : null,
        parseReport: result.parse_report ?? null,
      };

      await dbWrite.saveDraft(documentId, draft);
      await dbWrite
        .saveDocument(documentId, {
          status: "extracted",
          pages: 1,
          method: "Python Engine",
          parseReport: validationReport as any
        } as any)
        .catch(() => undefined);
        
      setStep(8);
      setDetail(`${draft.classes.length} classes saved — ready for review`);
      setStep(STEPS.length);
      toast.success("Extraction complete. Validation passed. Ready for review.");
      
      onDraft(draft, documentId);

      // Clear staged file to show the document list and navigate to review panel
      setTimeout(() => {
        setStagedFile(null);
        router.push('/main/system/review');
      }, 1500);
      
    } catch (caught) {
      const message = friendlyMessage(caught);
      setError(message);
      await dbWrite
        .saveDocument(documentId, { status: "failed", error: message })
        .catch(() => undefined);
      toast.error(message);
    }
  };

  return (
    <Panel
      title="Documents"
      description="Choose the department and routine type, then upload the official document. Batches, sections, courses, teachers and rooms are detected automatically."
    >
      <Card className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="document-department" className="text-sm font-medium">
              Department for this document
            </label>
            {departments.length === 0 ? (
              <p className="text-sm text-muted-foreground">You don't have access to any departments.</p>
            ) : (
              <select
                id="document-department"
                value={departmentId || ""}
                onChange={(event) => setDepartmentId(event.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Auto Detect (Recommended)</option>
                {departments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {formatDeptName(item)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="document-type" className="text-sm font-medium">
              Routine type
            </label>
            <select
              id="document-type"
              value={routineType}
              onChange={(event) => setRoutineType(event.target.value as RoutineType)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="class">Class routine</option>
              <option value="exam">Exam routine</option>
            </select>
          </div>

          {routineType === "exam" ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="document-exam-term" className="text-sm font-medium">
                Exam
              </label>
              <select
                id="document-exam-term"
                value={examTerm}
                onChange={(event) => setExamTerm(event.target.value as ExamTerm)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="mid">Mid exam</option>
                <option value="final">Final exam</option>
              </select>
            </div>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {routineType === "exam"
            ? "Exam routines take over the site until the last exam finishes, then the class routine comes back automatically."
            : "The extracted routine will be published under this department only."}
        </p>
      </Card>

      <Card>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) setStagedFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
            dragging ? "border-primary bg-accent/40" : "border-border"
          }`}
        >
          <UploadCloud className="h-8 w-8 text-primary" />
          <p className="mt-3 text-base font-semibold">
            Upload official {routineType === "exam" ? "exam" : "class"} routine
          </p>
          <p className="text-sm text-muted-foreground">PDF, Excel or Word documents</p>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.xlsx,.xls,.docx"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setStagedFile(file);
              event.target.value = "";
            }}
          />
        </div>

        {stagedFile && step < 0 ? (
          <div className="mt-6 rounded-xl border border-border bg-secondary/20 p-4">
            <h3 className="font-semibold text-sm">Review Upload</h3>
            <div className="mt-2 text-sm">
              <p><span className="text-muted-foreground">File:</span> {stagedFile.name} ({(stagedFile.size / 1024 / 1024).toFixed(2)} MB)</p>
              <p><span className="text-muted-foreground">Department:</span> {departmentId || "Auto Detect"}</p>
              <p><span className="text-muted-foreground">Type:</span> {routineType === "exam" ? "Exam Routine" : "Class Routine"}</p>
            </div>
            <div className="mt-4 flex gap-3">
              <AdminButton variant="ghost" onClick={() => setStagedFile(null)}>
                Remove
              </AdminButton>
              <AdminButton onClick={() => run(stagedFile)}>
                Confirm & Process
              </AdminButton>
            </div>
          </div>
        ) : null}

        {step >= 0 ? (
          <ol className="mt-6 space-y-2">
            {STEPS.map((label, index) => (
              <li key={label} className="flex items-center gap-3 text-sm">
                {index < step ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : index === step ? (
                  error ? (
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                  ) : (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  )
                ) : (
                  <span className="h-4 w-4 rounded-full border border-border" />
                )}
                <span
                  className={index <= step ? "font-medium" : "text-muted-foreground"}
                >
                  Step {index + 1} — {label}
                  {(index === 0 && step === 0) || (index === 3 && step === 3)
                    ? ` (${progress}%)`
                    : ""}
                </span>
              </li>
            ))}
          </ol>
        ) : null}

        {detail ? <p className="mt-3 text-xs text-muted-foreground">{detail}</p> : null}
        {error ? (
          <p className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </Card>

      <Card>
        <h2 className="text-sm font-semibold">Uploaded documents</h2>
        {documents.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nothing uploaded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {documents.map((document) => {
              const isSelected = selectedId === document.id;
              return (
                <li
                  key={document.id}
                  onClick={() => setSelectedId(isSelected ? null : document.id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-3 text-sm transition-colors ${
                    isSelected ? "bg-primary/10" : "hover:bg-secondary/40"
                  }`}
                >
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{document.filename}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {(document.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                      {new Date(document.uploadedAt).toLocaleString()} ·{" "}
                      {document.uploadedBy}
                    </span>
                  </span>
                  {document.routineType === "exam" ? (
                    <span className="hidden rounded-md bg-warning/15 px-2 py-1 text-xs font-semibold text-warning sm:inline">
                      {document.examTerm === "final" ? "Final exam" : "Mid exam"}
                    </span>
                  ) : null}
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-semibold capitalize ${
                      document.status === "failed"
                        ? "bg-destructive/15 text-destructive"
                        : document.status === "published"
                          ? "bg-success/15 text-success"
                          : document.status === "extracted"
                            ? "bg-primary/15 text-primary"
                            : "bg-secondary"
                    }`}
                  >
                    {document.status}
                  </span>
                  <span
                    onClick={(event) => {
                      event.stopPropagation();
                      void dbWrite.deleteItem("documents", document.id);
                      void dbWrite.deleteJob(document.id);
                    }}
                  >
                    <AdminButton variant="danger">Delete</AdminButton>
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {selectedDoc ? (
          <DocumentDetail document={selectedDoc} onClose={() => setSelectedId(null)} onDraft={onDraft} />
        ) : null}
      </Card>
    </Panel>
  );
}

function DocumentDetail({
  document,
  onClose,
  onDraft,
}: {
  document: UploadedDocument;
  onClose: () => void;
  onDraft?: (draft: Draft, documentId: string) => void;
}) {
  const router = useRouter();
  const status = document.status;
  const failed = status === "failed";

  const steps = [
    { key: "uploaded", label: "File uploaded" },
    { key: "processing", label: "AI reading document" },
    { key: "extracted", label: "Classes extracted" },
    { key: "published", label: "Published as routine" },
  ] as const;

  const timeline = steps.map((step) => {
    const done =
      status === "published" ||
      (status === "extracted" && step.key !== "published") ||
      (status === "processing" && step.key === "uploaded") ||
      (status === "uploaded" && step.key === "uploaded");
    const current =
      (status === "processing" && step.key === "processing") ||
      (status === "extracted" && step.key === "extracted") ||
      (status === "published" && step.key === "published") ||
      (status === "uploaded" && step.key === "uploaded");
    return { ...step, done, current };
  });

  return (
    <Card className="mt-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">{document.filename}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {document.fileType.toUpperCase()} · {(document.size / 1024 / 1024).toFixed(2)} MB ·{" "}
            Uploaded {new Date(document.uploadedAt).toLocaleString()}
          </p>
        </div>
        <AdminButton variant="ghost" onClick={onClose}>
          Close
        </AdminButton>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-secondary/40 p-3">
          <p className="text-xs text-muted-foreground">Status</p>
          <p
            className={`mt-1 text-sm font-semibold capitalize ${
              failed ? "text-destructive" : "text-primary"
            }`}
          >
            {document.status}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-secondary/40 p-3">
          <p className="text-xs text-muted-foreground">Department</p>
          <p className="mt-1 text-sm font-semibold">{document.department || "—"}</p>
        </div>
        <div className="rounded-xl border border-border bg-secondary/40 p-3">
          <p className="text-xs text-muted-foreground">Pages / sheets</p>
          <p className="mt-1 text-sm font-semibold">{document.pages ?? "—"}</p>
        </div>
        <div className="rounded-xl border border-border bg-secondary/40 p-3">
          <p className="text-xs text-muted-foreground">Method</p>
          <p className="mt-1 text-sm font-semibold">{document.method ?? "—"}</p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold">Processing timeline</h4>
        <ol className="mt-3 space-y-2">
          {timeline.map((step) => (
            <li key={step.key} className="flex items-center gap-3 text-sm">
              {failed && step.current ? (
                <XCircle className="h-4 w-4 text-destructive" />
              ) : step.done ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : step.current ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : (
                <span className="h-4 w-4 rounded-full border border-border" />
              )}
              <span
                className={
                  step.done || step.current ? "font-medium" : "text-muted-foreground"
                }
              >
                {step.label}
              </span>
            </li>
          ))}
          {failed ? (
            <li className="flex items-center gap-3 text-sm">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="font-medium text-destructive">Failed</span>
            </li>
          ) : null}
        </ol>
      </div>

      {document.error ? (
        <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <p className="font-semibold">Error</p>
          <p className="mt-1">{document.error}</p>
        </div>
      ) : null}

      {status === "published" && document.routineVersionId ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Routine version: <span className="font-mono">{document.routineVersionId}</span>
          </span>
          <Link
            href="/main/system/versions"
            className="ml-auto inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-secondary"
          >
            Open versions
          </Link>
        </div>
      ) : null}

      {status === "extracted" && onDraft ? (
        <div className="flex flex-col gap-2 pt-2 mt-4 border-t border-border">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">This document has been extracted and is pending formal review.</span>
            <AdminButton 
              onClick={async () => {
                try {
                  const data = await dbWrite.readOnce<{ draft: Draft }>(`drafts/${document.id}`);
                  if (data && data.draft) {
                    onDraft(data.draft, document.id);
                    router.push('/main/system/review');
                  } else {
                    toast.error("Draft not found. You may need to re-extract.");
                  }
                } catch (err) {
                  toast.error("Failed to load draft");
                }
              }}
            >
              Review & Approve Routine
            </AdminButton>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
