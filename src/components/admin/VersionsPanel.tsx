"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Layers,
  Calendar,
  Clock,
  AlertTriangle,
  Upload,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  dbWrite,
  useActiveExamVersionId,
  useActiveVersionId,
  useDbValue,
  useDepartments,
  useVersionsMeta,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { VersionEditor } from "./VersionEditor";
import "./admin-dashboard.css";

export function VersionsPanel() {
  const { departments } = useDepartments();
  const [selected, setSelected] = useState<string | null>(null);
  const department = findDepartment(departments, selected);
  const { versions } = useVersionsMeta(department.id);
  const { versionId } = useActiveVersionId(department.id);
  const { versionId: examVersionId } = useActiveExamVersionId(department.id);
  const { data: hiddenFlag } = useDbValue<boolean>(
    versionId ? `routines/versions/${versionId}/metadata/hidden` : null,
  );
  const [confirming, setConfirming] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const liveHidden = hiddenFlag === true;

  const activeLiveVersion = useMemo(() => {
    return versions.find((v) => v.id === versionId);
  }, [versions, versionId]);

  const activeExamVersion = useMemo(() => {
    return versions.find((v) => v.id === examVersionId);
  }, [versions, examVersionId]);

  const examCount = useMemo(() => {
    return versions.filter((v) => v.routineType === "exam").length;
  }, [versions]);

  const makeLive = async (id: string, isExam: boolean) => {
    if (isExam) await dbWrite.setActiveExamVersion(id, department.id);
    else await dbWrite.setActiveVersion(id, department.id);
    await dbWrite.setVersionHidden(id, false);
    toast.success(
      isExam
        ? `Exam routine is now live for ${department.name}.`
        : `Class routine version is now live for ${department.name}.`,
    );
  };

  const toggleHidden = async (id: string, hidden: boolean) => {
    await dbWrite.setVersionHidden(id, hidden);
    toast.success(hidden ? "Routine hidden from students." : "Routine is visible again.");
  };

  const removeVersion = async (id: string) => {
    if (id === versionId) await dbWrite.clearActiveVersion(department.id);
    if (id === examVersionId) await dbWrite.clearActiveExamVersion(department.id);
    await dbWrite.deleteVersion(id);
    setConfirming(null);
    if (editing === id) setEditing(null);
    toast.success("Version permanently deleted.");
  };

  return (
    <div className="diu-admin-wrap diu-versions-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Routine Versions</h1>
            <p className="diu-lead-sub">
              Every extracted routine is preserved per department. Choose which one students see, hide temporarily, or edit inline.
            </p>
          </div>

          <Link href="/main/system/documents" className="diu-bt p">
            <Upload className="h-4 w-4" /> Upload Document
          </Link>
        </div>
      </div>

      {/* Department Pills */}
      {departments.length > 0 && (
        <div className="diu-rtn-dept-bar" role="tablist" aria-label="Select department">
          {departments.map((item) => {
            const isActive = item.id === department.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-pressed={isActive}
                onClick={() => {
                  setSelected(item.id);
                  setEditing(null);
                  setConfirming(null);
                }}
                className={`diu-rtn-dept-chip ${isActive ? "active" : ""}`}
              >
                {formatDeptName(item)}
              </button>
            );
          })}
        </div>
      )}

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Versions</small>
          <b>{versions.length}</b>
          <span>{department.name}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Live Class Routine</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">
              {activeLiveVersion ? (activeLiveVersion.semester || "Active") : "None"}
            </b>
            {activeLiveVersion && (
              <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
                <CheckCircle2 className="h-3 w-3" /> Live
              </span>
            )}
          </div>
          <span>{activeLiveVersion?.academicYear || "No active version"}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Exam Routines</small>
          <b>{examCount}</b>
          <span>
            {activeExamVersion ? `Live: ${activeExamVersion.semester || "Exam"}` : "None active"}
          </span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Student Visibility</small>
          <div className="flex items-center gap-2 mt-1">
            <b className={`text-xl ${liveHidden ? "text-amber-500" : "text-emerald-500"}`}>
              {liveHidden ? "Hidden" : "Public"}
            </b>
          </div>
          <span>{liveHidden ? "Students see no routine" : "Published to students"}</span>
        </div>
      </div>

      {/* Hidden Live Warning */}
      {liveHidden && (
        <div className="diu-rtn-conflict-alert mt-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-500" />
            <div className="flex-1">
              <h3 className="font-bold text-amber-500">Live routine is currently hidden</h3>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                The active routine for {department.name} has been hidden. Students accessing the app or bot will see no routine.
              </p>
            </div>
            {versionId && (
              <button
                type="button"
                onClick={() => void toggleHidden(versionId, false)}
                className="diu-bt sm"
              >
                <Eye className="h-3.5 w-3.5" /> Make Visible
              </button>
            )}
          </div>
        </div>
      )}

      {/* Versions List */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Archived & Active Versions ({versions.length})
          </h2>
          <span className="text-xs text-[var(--mut)]">
            Showing all uploads for {department.name}
          </span>
        </div>

        {versions.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
              <Layers className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">
                No routine versions for {department.name} yet
              </h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                Upload an official routine document (.pdf or .xlsx) from the Documents panel to parse and generate this department&apos;s first routine version.
              </p>
            </div>
            <Link href="/main/system/documents" className="diu-bt p inline-flex">
              <Upload className="h-4 w-4" /> Go to Documents Panel
            </Link>
          </div>
        ) : (
          <div className="diu-ver-list">
            {versions.map((version) => {
              const isExam = version.routineType === "exam";
              const isLive = version.id === (isExam ? examVersionId : versionId);
              const isHidden = version.hidden === true;
              const examOver =
                isExam && Boolean(version.examEndsAt && Date.now() > version.examEndsAt);
              const isEditing = editing === version.id;
              const isConfirming = confirming === version.id;

              return (
                <div
                  key={version.id}
                  className={`diu-ver-item ${isLive ? "is-live" : ""}`}
                >
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span>{version.semester || version.id}</span>
                        {version.academicYear && (
                          <span className="text-xs font-normal text-[var(--mut)]">
                            · {version.academicYear}
                          </span>
                        )}
                        {isLive && (
                          <span className="diu-doc-pl ok">
                            <CheckCircle2 className="h-3 w-3" /> Live
                          </span>
                        )}
                      </div>

                      <div className="diu-ver-meta">
                        Uploaded {new Date(version.uploadedAt).toLocaleString()} by{" "}
                        <span className="text-[var(--fg)] font-medium">
                          {version.uploadedBy || "System Admin"}
                        </span>
                      </div>

                      <div className="diu-ver-tags">
                        <span
                          className={`diu-rtn-tag ${
                            isExam ? "room" : ""
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {isExam
                            ? version.examTerm === "final"
                              ? "Final Exam Routine"
                              : "Mid Exam Routine"
                            : "Class Routine"}
                        </span>

                        {isHidden && (
                          <span className="diu-doc-pl wn">
                            <EyeOff className="h-3 w-3" /> Hidden
                          </span>
                        )}

                        {isExam && version.examEndsAt && (
                          <span className="diu-rtn-tag">
                            <Clock className="h-3 w-3" />
                            {examOver ? "Finished" : "Runs until"}{" "}
                            {new Date(version.examEndsAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="diu-ver-actions">
                      {!isLive && (
                        <button
                          type="button"
                          onClick={() => void makeLive(version.id, isExam)}
                          className="diu-bt p sm"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Make Live
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void toggleHidden(version.id, !isHidden)}
                        className="diu-bt sm"
                        title={isHidden ? "Unhide from students" : "Hide from students"}
                      >
                        {isHidden ? (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Show
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Hide
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditing(isEditing ? null : version.id)}
                        className={`diu-bt sm ${isEditing ? "active" : ""}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        {isEditing ? "Close Editor" : "Edit Routine"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirming(version.id)}
                        className="diu-bt cf sm"
                        title="Delete this version"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>

                  {/* Confirm Delete Banner */}
                  {isConfirming && (
                    <div className="diu-ver-confirm">
                      <p>
                        Are you sure you want to delete this version permanently
                        {isLive ? " (this will leave students with no active routine)" : ""}?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void removeVersion(version.id)}
                          className="diu-bt cf sm"
                        >
                          Yes, Delete Version
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          className="diu-bt sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Version Editor */}
                  {isEditing && (
                    <div className="diu-ver-editor-box">
                      <VersionEditor
                        versionId={version.id}
                        label={`${version.semester || version.id}${isLive ? " (Live)" : ""}`}
                        onClose={() => setEditing(null)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
