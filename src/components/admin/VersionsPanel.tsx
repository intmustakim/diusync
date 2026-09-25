import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import {
  dbWrite,
  useActiveExamVersionId,
  useActiveVersionId,
  useDbValue,
  useDepartments,
  useVersionsMeta,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { AdminButton, Card, Panel } from "./ui";
import { VersionEditor } from "./VersionEditor";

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

  const makeLive = async (id: string, isExam: boolean) => {
    if (isExam) await dbWrite.setActiveExamVersion(id, department.id);
    else await dbWrite.setActiveVersion(id, department.id);
    await dbWrite.setVersionHidden(id, false);
    toast.success(
      isExam
        ? `This exam routine is now live for ${department.name} until its last exam ends.`
        : `This version is now live for ${department.name}.`,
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
    toast.success("Version deleted.");
  };

  return (
    <Panel
      title="Routine versions"
      description="Every upload is kept per department. Choose which one students see, hide it temporarily, or delete it."
    >
      <div className="flex flex-wrap gap-2">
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
            {formatDeptName(item)}
          </button>
        ))}
      </div>

      {liveHidden ? (
        <Card className="border-warning/60 bg-warning/10">
          <p className="text-sm font-medium">
            The live routine for {department.name} is hidden — students see no routine.
          </p>
        </Card>
      ) : null}

      <Card>
        {versions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No versions for {department.name} yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {versions.map((version) => {
              const isExam = version.routineType === "exam";
              const isLive = version.id === (isExam ? examVersionId : versionId);
              const isHidden = version.hidden === true;
              const examOver =
                isExam && !!version.examEndsAt && Date.now() > version.examEndsAt;
              return (
                <li key={version.id} className="py-4">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {version.semester || version.id}
                        {version.academicYear ? ` · ${version.academicYear}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs break-words text-muted-foreground">
                        Uploaded {new Date(version.uploadedAt).toLocaleString()} by{" "}
                        {version.uploadedBy}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
                            isExam ? "bg-warning/15 text-warning" : "bg-secondary"
                          }`}
                        >
                          {isExam
                            ? version.examTerm === "final"
                              ? "Final exam routine"
                              : "Mid exam routine"
                            : "Class routine"}
                        </span>
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-success/15 px-2 py-1 text-xs font-semibold text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Live
                          </span>
                        ) : null}
                        {isHidden ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-semibold">
                            <EyeOff className="h-3.5 w-3.5" /> Hidden
                          </span>
                        ) : null}
                        {isExam && version.examEndsAt ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-muted-foreground">
                            {examOver ? "Finished" : "Runs until"}{" "}
                            {new Date(version.examEndsAt).toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      {isLive ? null : (
                        <AdminButton onClick={() => void makeLive(version.id, isExam)}>
                          Make live
                        </AdminButton>
                      )}
                      <AdminButton
                        variant="ghost"
                        onClick={() => void toggleHidden(version.id, !isHidden)}
                      >
                        {isHidden ? (
                          <>
                            <Eye className="h-4 w-4" /> Show
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4" /> Hide
                          </>
                        )}
                      </AdminButton>
                      <AdminButton
                        variant="ghost"
                        onClick={() =>
                          setEditing(editing === version.id ? null : version.id)
                        }
                      >
                        <Pencil className="h-4 w-4" />{" "}
                        {editing === version.id ? "Close" : "Edit"}
                      </AdminButton>
                      <AdminButton
                        variant="danger"
                        onClick={() => setConfirming(version.id)}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </AdminButton>
                    </div>
                  </div>

                  {confirming === version.id ? (
                    <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                      <p className="text-sm">
                        Delete this version permanently
                        {isLive ? " and leave students with no live routine" : ""}?
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <AdminButton
                          variant="danger"
                          onClick={() => void removeVersion(version.id)}
                        >
                          Yes, delete
                        </AdminButton>
                        <AdminButton variant="ghost" onClick={() => setConfirming(null)}>
                          Cancel
                        </AdminButton>
                      </div>
                    </div>
                  ) : null}

                  {editing === version.id ? (
                    <VersionEditor
                      versionId={version.id}
                      label={`${version.semester || version.id}${isLive ? " (live)" : ""}`}
                      onClose={() => setEditing(null)}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </Panel>
  );
}
