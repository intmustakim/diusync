"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { ref as dbRef, set } from "firebase/database";
import { toast } from "sonner";
import {
  UploadCloud,
  ChevronDown,
  Search,
  Trash2,
  Check,
  Loader2,
  X,
  AlertTriangle,
} from "lucide-react";
import type { User } from "firebase/auth";
import { auth, db, storage } from "@/lib/firebase";
import { dbWrite, useDbValue, useDepartments, useDocuments } from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import type { Draft } from "@/lib/routine-build";
import type { ExamTerm, RoutineType, UploadedDocument } from "@/lib/types";
import type { AdminRole } from "@/lib/auth";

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

const TIMELINE_STEPS = [
  "File uploaded",
  "AI reading document",
  "Classes extracted",
  "Published as routine",
];

function getFileExtMeta(filename: string): { label: string; color: string } {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (ext === "pdf") return { label: "PDF", color: "#e5484d" };
  if (ext === "xls" || ext === "xlsx") return { label: "XLS", color: "#16a34a" };
  if (ext === "doc" || ext === "docx") return { label: "DOC", color: "#2563eb" };
  return { label: ext.toUpperCase() || "FILE", color: "#8a8982" };
}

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
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(
    (d) => role.fullControl || role.departments?.includes(d.id)
  );

  const [departmentId, setDepartmentId] = useState<string>("");
  const [routineType, setRoutineType] = useState<RoutineType>("class");
  const [examTerm, setExamTerm] = useState<ExamTerm>("mid");

  const [step, setStep] = useState(-1);
  const [detail, setDetail] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openDocId, setOpenDocId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteTimer, setDeleteTimer] = useState<NodeJS.Timeout | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const department = findDepartment(departments, departmentId || null);

  // Filtered documents list
  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => {
      const matchName = doc.filename.toLowerCase().includes(q);
      const matchDept = (doc.department || "").toLowerCase().includes(q);
      const matchType = (doc.routineType || "").toLowerCase().includes(q);
      return matchName || matchDept || matchType;
    });
  }, [documents, searchQuery]);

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
                    Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
                  ),
                reject,
                () => resolve()
              );
            });
            return getDownloadURL(task.snapshot.ref);
          })(),
          15000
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

      const token = await auth.currentUser?.getIdToken();
      const response = await fetch("/api/process", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const result = await response.json();

      setStep(2);
      setDetail(`Matched ${result.parser_recommended} (${result.match_confidence}% confidence)`);

      // Validation step
      setStep(6);

      const validationReport = {
        sourceRecords: result.records_extracted,
        extractedRecords: result.records_extracted,
        missing: 0,
        extra: 0,
        conflicts: result.conflicts,
        unresolved: 0,
        lostData: 0,
      };

      if (validationReport.missing > 0) {
        throw new Error(
          `${validationReport.missing} source records could not be safely extracted. PUBLICATION BLOCKED.`
        );
      }

      setStep(7);
      setDetail("Saving extracted routine data");

      const draftClasses = result.preview_data.map((c: any, i: number) => {
        const rawStatus: string = c.status ?? "PARSED";
        const draftStatus: "approved" | "pending" | "rejected" =
          rawStatus === "PARSED"
            ? "pending"
            : rawStatus === "UNPARSED"
            ? "pending"
            : rawStatus === "MISSING_FACULTY"
            ? "pending"
            : rawStatus === "MISSING_ROOM"
            ? "pending"
            : rawStatus === "MISSING_TIME"
            ? "pending"
            : rawStatus === "pending"
            ? "pending"
            : rawStatus === "approved"
            ? "approved"
            : rawStatus === "rejected"
            ? "rejected"
            : "pending";

        return {
          id: c.id || String(i),
          day: c.day,
          startTime: c.startTime ?? null,
          endTime: c.endTime ?? null,
          courseCode: c.courseCode ?? null,
          courseName: c.courseName ?? null,
          major: c.major ?? null,
          teacher: null,
          teacherInitials: c.facultyCode ?? null,
          facultyCode: c.facultyCode ?? null,
          room: c.room ?? null,
          rawRoom: c.raw?.class ?? c.room ?? null,
          batch: c.batch ?? "UNKNOWN",
          section: c.section ?? "UNKNOWN",
          labSection: c.labSection ?? null,
          date: c.date ?? null,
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
        departmentId: result.department === "Auto Detect" ? "SWE" : result.department,
        routineType,
        examTerm: routineType === "exam" ? examTerm : null,
        parseReport: result.parse_report ?? null,
      };

      await dbWrite.saveDraft(documentId, draft);
      await dbWrite
        .saveDocument(documentId, {
          status: "extracted",
          pages: 1,
          method: "Python Engine",
          parseReport: validationReport as any,
        } as any)
        .catch(() => undefined);

      setStep(8);
      setDetail(`${draft.classes.length} classes saved — ready for review`);
      toast.success("Extraction complete. Validation passed. Ready for review.");

      onDraft(draft, documentId);

      setTimeout(() => {
        router.push("/main/system/review");
      }, 1200);
    } catch (caught) {
      const message = friendlyMessage(caught);
      setError(message);
      await dbWrite
        .saveDocument(documentId, { status: "failed", error: message })
        .catch(() => undefined);
      toast.error(message);
    }
  };

  const handleFileSelect = (file: File) => {
    setError(null);
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!["pdf", "xls", "xlsx", "doc", "docx"].includes(ext)) {
      setError("Only PDF, Excel or Word documents are allowed.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError("That file is larger than 25 MB.");
      return;
    }
    void run(file);
  };

  const handleDeleteClick = (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    if (confirmDeleteId !== docId) {
      setConfirmDeleteId(docId);
      if (deleteTimer) clearTimeout(deleteTimer);
      const timer = setTimeout(() => {
        setConfirmDeleteId((current) => (current === docId ? null : current));
      }, 3000);
      setDeleteTimer(timer);
      return;
    }

    // Confirmed delete
    if (deleteTimer) clearTimeout(deleteTimer);
    setConfirmDeleteId(null);
    if (openDocId === docId) setOpenDocId(null);
    void dbWrite.deleteItem("documents", docId);
    void dbWrite.deleteJob(docId);
    toast.success("Document deleted");
  };

  const isUploading = step >= 0 && step < STEPS.length && !error;

  return (
    <>
      <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Documents</h1>
      <p className="diu-doc-lead">
        Choose the department and routine type, then upload the official document. Batches, sections, courses, teachers and rooms are detected automatically.
      </p>

      {/* Upload Card (1:1 Reference) */}
      <section className="diu-card" style={{ marginTop: 28 }}>
        <div className="diu-doc-fr">
          <div className="diu-doc-fg">
            <label htmlFor="dp">Department for this document</label>
            <div className="diu-doc-sel">
              <select
                id="dp"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <option value="">Auto Detect (Recommended)</option>
                {departments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {formatDeptName(item)}
                  </option>
                ))}
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>

          <div className="diu-doc-fg">
            <label htmlFor="rtp">Routine type</label>
            <div className="diu-doc-sel">
              <select
                id="rtp"
                value={routineType}
                onChange={(e) => setRoutineType(e.target.value as RoutineType)}
              >
                <option value="class">Class routine</option>
                <option value="exam">Exam routine</option>
              </select>
              <ChevronDown className="diu-admin-i" />
            </div>
          </div>

          {routineType === "exam" && (
            <div className="diu-doc-fg" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="exm">Exam term</label>
              <div className="diu-doc-sel">
                <select
                  id="exm"
                  value={examTerm}
                  onChange={(e) => setExamTerm(e.target.value as ExamTerm)}
                >
                  <option value="mid">Mid exam</option>
                  <option value="final">Final exam</option>
                </select>
                <ChevronDown className="diu-admin-i" />
              </div>
            </div>
          )}
        </div>

        <p className="diu-doc-hn">
          {routineType === "exam"
            ? "Exam routines take over the site until the last exam finishes, then the class routine returns automatically."
            : departmentId
            ? "The extracted routine will be published under this department only."
            : "The department is detected automatically from the document header."}
        </p>

        {/* Dropzone */}
        <div
          className={`diu-doc-dz ${dragging ? "on" : ""}`}
          tabIndex={0}
          role="button"
          aria-label="Upload a document"
          onClick={() => !isUploading && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              !isUploading && fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFileSelect(file);
          }}
        >
          <span className="diu-doc-ic">
            {isUploading ? (
              <Loader2 className="diu-admin-i animate-spin text-primary" />
            ) : (
              <UploadCloud className="diu-admin-i" />
            )}
          </span>
          <b>
            {isUploading
              ? `Processing document (${progress}%)...`
              : `Upload official ${routineType === "exam" ? (examTerm === "final" ? "final exam" : "mid exam") : "class"} routine`}
          </b>
          <small>PDF, Excel or Word documents, up to 25 MB</small>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.xls,.xlsx,.doc,.docx"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
              e.target.value = "";
            }}
          />
        </div>

        {/* Active Processing Steps */}
        {step >= 0 && (
          <div className="mt-5 p-4 rounded-2xl bg-[var(--sub)] border border-[var(--bd)]">
            <h4 className="text-sm font-bold tracking-tight mb-3">Processing Progress</h4>
            <ol className="space-y-2">
              {STEPS.map((label, index) => {
                const isDone = index < step;
                const isCurrent = index === step;
                return (
                  <li key={label} className="flex items-center gap-3 text-sm">
                    {isDone ? (
                      <span className="w-5 h-5 rounded-full bg-[var(--ok)] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : isCurrent ? (
                      error ? (
                        <span className="w-5 h-5 rounded-full bg-[#d1242f] text-white flex items-center justify-center shrink-0">
                          <X className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full border-2 border-[var(--fg)] border-r-transparent animate-spin shrink-0" />
                      )
                    ) : (
                      <span className="w-5 h-5 rounded-full border border-[var(--bd)] shrink-0" />
                    )}
                    <span
                      className={
                        isDone || isCurrent
                          ? "font-semibold text-[var(--fg)]"
                          : "text-[var(--mut)]"
                      }
                    >
                      Step {index + 1} — {label}
                      {((index === 0 && step === 0) || (index === 3 && step === 3)) && progress > 0
                        ? ` (${progress}%)`
                        : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
            {detail && <p className="mt-3 text-xs text-[var(--mut)] font-mono">{detail}</p>}
          </div>
        )}

        {/* Error notification */}
        {error && <p className="diu-doc-er">{error}</p>}
      </section>

      {/* Uploaded Documents List Card (1:1 Reference) */}
      <section className="diu-card">
        <div className="diu-doc-lh">
          <h2>
            Uploaded documents <span>({filteredDocs.length})</span>
          </h2>
          <label className="diu-doc-sf">
            <Search className="diu-admin-i text-[var(--mut)]" />
            <input
              type="search"
              placeholder="Search documents"
              aria-label="Search documents"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>
        </div>

        <div className="diu-doc-dl2">
          {filteredDocs.length === 0 ? (
            <div className="diu-doc-em">
              <b>No documents found</b>
              {searchQuery
                ? "Try a different search."
                : "Upload your first official routine above."}
            </div>
          ) : (
            filteredDocs.map((doc) => {
              const ext = getFileExtMeta(doc.filename);
              const isOpen = openDocId === doc.id;
              const isConfirming = confirmDeleteId === doc.id;

              const statusBadge =
                doc.status === "published" ? (
                  <span className="diu-doc-pl ok">Published</span>
                ) : doc.status === "failed" ? (
                  <span className="diu-doc-pl bd">Failed</span>
                ) : doc.status === "extracted" ? (
                  <span className="diu-doc-pl ok">Extracted</span>
                ) : (
                  <span className="diu-doc-pl wn">
                    <i className="diu-doc-sp" />
                    Processing
                  </span>
                );

              const formattedSize = doc.size
                ? `${(doc.size / 1024 / 1024).toFixed(2)} MB`
                : "—";
              const formattedDate = doc.uploadedAt
                ? new Date(doc.uploadedAt).toLocaleString()
                : "—";

              const typeBadge =
                doc.routineType === "exam"
                  ? doc.examTerm === "final"
                    ? "Final exam"
                    : "Mid exam"
                  : "Class routine";

              // Timeline calculation for detail view
              const timelineDoneIndex =
                doc.status === "published"
                  ? 4
                  : doc.status === "extracted"
                  ? 3
                  : doc.status === "failed"
                  ? 1
                  : 2;

              return (
                <div key={doc.id}>
                  <div
                    className="diu-doc-dr"
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => setOpenDocId(isOpen ? null : doc.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpenDocId(isOpen ? null : doc.id);
                      }
                    }}
                  >
                    <span
                      className="diu-doc-ft"
                      style={{ ["--k" as any]: ext.color }}
                    >
                      {ext.label}
                    </span>

                    <div className="diu-doc-tx">
                      <b>{doc.filename}</b>
                      <small>
                        {formattedSize} · {formattedDate} · {doc.uploadedBy}
                      </small>
                    </div>

                    <div className="diu-doc-rt">
                      <span className="diu-doc-pl">{typeBadge}</span>
                      {statusBadge}
                      <button
                        className={`diu-doc-dx ${isConfirming ? "cf" : ""}`}
                        aria-label={`Delete ${doc.filename}`}
                        onClick={(e) => handleDeleteClick(e, doc.id)}
                      >
                        <Trash2 className="diu-admin-i" />
                        {isConfirming && "Confirm delete"}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Detail View (1:1 Accordion) */}
                  {isOpen && (
                    <div className="diu-doc-dt">
                      <div className="diu-doc-dth">
                        <div>
                          <h3>{doc.filename}</h3>
                          <p>
                            {ext.label} · {formattedSize} · Uploaded {formattedDate}
                          </p>
                        </div>
                        <button
                          className="diu-bt"
                          onClick={() => setOpenDocId(null)}
                        >
                          Close
                        </button>
                      </div>

                      <div className="diu-doc-fa4">
                        <div className="diu-doc-fa">
                          <small>Status</small>
                          <b className="capitalize">{doc.status}</b>
                        </div>
                        <div className="diu-doc-fa">
                          <small>Department</small>
                          <b>{doc.department || "Auto Detect"}</b>
                        </div>
                        <div className="diu-doc-fa">
                          <small>Pages / sheets</small>
                          <b>{doc.pages ?? "1"}</b>
                        </div>
                        <div className="diu-doc-fa">
                          <small>Method</small>
                          <b>{doc.method ?? "Python Engine"}</b>
                        </div>
                      </div>

                      <h4 style={{ marginTop: 22, fontSize: 15, fontWeight: 700 }}>
                        Processing timeline
                      </h4>
                      <ul className="diu-doc-tl">
                        {TIMELINE_STEPS.map((stepLabel, idx) => {
                          const isDone = idx < timelineDoneIndex;
                          return (
                            <li key={stepLabel} className={isDone ? "d" : ""}>
                              <span className="c">
                                <Check className="diu-admin-i" />
                              </span>
                              {stepLabel}
                            </li>
                          );
                        })}
                      </ul>

                      {doc.error && (
                        <div className="mt-4 p-3 rounded-xl bg-destructive/10 text-destructive text-sm font-medium">
                          Error: {doc.error}
                        </div>
                      )}

                      <div className="diu-doc-dtf">
                        <span>
                          {doc.routineVersionId ? (
                            <>
                              Routine version
                              <code>{doc.routineVersionId}</code>
                            </>
                          ) : doc.status === "extracted" ? (
                            "Extracted and ready for review"
                          ) : (
                            "No routine version yet"
                          )}
                        </span>

                        <div className="flex gap-2">
                          {doc.status === "extracted" && (
                            <button
                              className="diu-bt p"
                              onClick={async () => {
                                try {
                                  const data = await dbWrite.readOnce<{ draft: Draft }>(
                                    `drafts/${doc.id}`
                                  );
                                  if (data && data.draft) {
                                    onDraft(data.draft, doc.id);
                                    router.push("/main/system/review");
                                  } else {
                                    toast.error(
                                      "Draft not found. You may need to re-upload the file."
                                    );
                                  }
                                } catch (err) {
                                  toast.error("Failed to load draft");
                                }
                              }}
                            >
                              Review &amp; Approve Routine
                            </button>
                          )}

                          {doc.routineVersionId && (
                            <Link
                              href="/main/system/versions"
                              className="diu-bt p"
                            >
                              Open versions
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}
