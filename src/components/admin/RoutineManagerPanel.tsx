import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import {
  dbWrite,
  useActiveVersionId,
  useClasses,
  useDepartments,
  useDirectory,
  useVersionsMeta,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { formatTime } from "@/lib/normalize";
import { detectConflicts } from "@/lib/routine-build";
import { DAY_ORDER } from "@/lib/types";
import type { ClassEntry } from "@/lib/types";
import { AdminButton, Card, Field, Panel } from "./ui";
import type { AdminRole } from "@/lib/auth";

const emptyDraft = {
  day: "Saturday",
  startTime: "08:30",
  endTime: "10:00",
  courseCode: "",
  courseName: "",
  teacher: "",
  room: "",
};

export function RoutineManagerPanel({ role }: { role: AdminRole }) {
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(d => role.fullControl || role.departments?.includes(d.id));
  const [departmentId, setDepartmentId] = useState<string | null>(null);

  const department = findDepartment(departments, departmentId);
  const { versionId } = useActiveVersionId(department.id);
  const { versions } = useVersionsMeta(department.id);
  const { directory } = useDirectory(versionId);
  const batches = Object.keys(directory).sort((a, b) => Number(a) - Number(b));
  const [batch, setBatch] = useState<string | null>(null);
  const activeBatch = batch ?? batches[0] ?? null;
  const sections = activeBatch ? (directory[activeBatch] ?? []) : [];
  const [section, setSection] = useState<string | null>(null);
  const activeSection = section && sections.includes(section) ? section : (sections[0] ?? null);
  const { classes } = useClasses(versionId, activeBatch ?? "", activeSection ?? "");
  const [draft, setDraft] = useState(emptyDraft);
  const [newSection, setNewSection] = useState("");

  const conflicts = useMemo(() => detectConflicts(classes), [classes]);

  const activeVersionLabel =
    versions.find((version) => version.id === versionId)?.semester ?? "none";

  const addClass = async () => {
    if (!versionId || !activeBatch || !activeSection) return;
    if (!draft.courseCode && !draft.courseName) {
      toast.error("Add at least a course code or name.");
      return;
    }
    await dbWrite.saveClass(versionId, activeBatch, activeSection, {
      ...draft,
      teacherInitials: draft.teacher,
    } as Omit<ClassEntry, "id">);
    setDraft(emptyDraft);
    toast.success("Class added.");
  };

  const departmentPicker = (
    <Card>
      <div className="flex flex-col gap-2">
        <label htmlFor="routine-manager-department" className="text-sm font-medium">
          Department
        </label>
        {departments.length === 0 ? (
          <p className="text-sm text-muted-foreground">You don't have access to any departments.</p>
        ) : (
          <select
            id="routine-manager-department"
            value={department.id}
            onChange={(event) => {
              setDepartmentId(event.target.value);
              setBatch(null);
              setSection(null);
            }}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm sm:max-w-sm"
          >
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {formatDeptName(item)}
              </option>
            ))}
          </select>
        )}
      </div>
    </Card>
  );

  if (departments.length === 0) {
    return (
      <Panel title="Routine Manager">
        {departmentPicker}
      </Panel>
    );
  }

  if (!versionId) {
    return (
      <Panel title="Routine Manager">
        {departmentPicker}
        <Card>
          <p className="text-sm text-muted-foreground">
            No routine is live for {department.name} yet. Upload an official routine
            document for this department first.
          </p>
        </Card>
      </Panel>
    );
  }

  return (
    <Panel
      title="Routine Manager"
      description={`Editing the live ${department.name} routine (${activeVersionLabel}). Changes appear publicly straight away.`}
    >
      {departmentPicker}
      <Card>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Batches
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {batches.map((item) => (
            <button
              key={item}
              onClick={() => {
                setBatch(item);
                setSection(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                item === activeBatch
                  ? "bg-primary text-primary-foreground"
                  : "border border-border hover:bg-secondary"
              }`}
            >
              {item}
            </button>
          ))}
          {batches.length === 0 ? (
            <p className="text-sm text-muted-foreground">No batches detected yet.</p>
          ) : null}
        </div>

        {activeBatch ? (
          <>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Sections in batch {activeBatch}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {sections.map((item) => (
                <button
                  key={item}
                  onClick={() => setSection(item)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                    item === activeSection
                      ? "bg-primary text-primary-foreground"
                      : "border border-border hover:bg-secondary"
                  }`}
                >
                  {item}
                </button>
              ))}
              <input
                value={newSection}
                onChange={(event) => setNewSection(event.target.value.toUpperCase())}
                placeholder="New section"
                className="w-32 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
              />
              <AdminButton
                variant="ghost"
                onClick={async () => {
                  if (!newSection) return;
                  await dbWrite.addSection(versionId, activeBatch, newSection);
                  setSection(newSection);
                  setNewSection("");
                }}
              >
                <Plus className="h-4 w-4" /> Add
              </AdminButton>
              {activeSection ? (
                <AdminButton
                  variant="danger"
                  onClick={async () => {
                    await dbWrite.deleteSection(versionId, activeBatch, activeSection);
                    setSection(null);
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete {activeSection}
                </AdminButton>
              ) : null}
            </div>
          </>
        ) : null}
      </Card>

      {conflicts.length > 0 ? (
        <Card className="border-warning/60 bg-warning/10">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4 text-warning" />
            {conflicts.length} overlapping class{conflicts.length > 1 ? "es" : ""} in this
            section
          </p>
        </Card>
      ) : null}

      {activeBatch && activeSection ? (
        <>
          <Card>
            <h2 className="text-sm font-semibold">
              Classes — Batch {activeBatch}, Section {activeSection}
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2">Day</th>
                    <th>Time</th>
                    <th>Course</th>
                    <th>Teacher</th>
                    <th>Room</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {classes.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2 font-medium">{entry.day}</td>
                      <td>
                        {formatTime(entry.startTime)} – {formatTime(entry.endTime)}
                      </td>
                      <td>
                        {entry.courseCode} {entry.courseName}
                      </td>
                      <td>{entry.teacher || entry.teacherInitials}</td>
                      <td>{entry.room}</td>
                      <td className="text-right">
                        <AdminButton
                          variant="danger"
                          onClick={() =>
                            void dbWrite.deleteClass(
                              versionId,
                              activeBatch,
                              activeSection,
                              entry.id,
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </AdminButton>
                      </td>
                    </tr>
                  ))}
                  {classes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-muted-foreground">
                        No classes in this section yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold">Add a class</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <label className="block text-sm">
                <span className="font-medium">Day</span>
                <select
                  value={draft.day}
                  onChange={(event) => setDraft({ ...draft, day: event.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  {DAY_ORDER.map((day: string) => (
                    <option key={day}>{day}</option>
                  ))}
                </select>
              </label>
              <Field label="Start" value={draft.startTime} onChange={(v) => setDraft({ ...draft, startTime: v })} />
              <Field label="End" value={draft.endTime} onChange={(v) => setDraft({ ...draft, endTime: v })} />
              <Field label="Room" value={draft.room} onChange={(v) => setDraft({ ...draft, room: v })} />
              <Field label="Course code" value={draft.courseCode} onChange={(v) => setDraft({ ...draft, courseCode: v })} />
              <Field label="Course name" value={draft.courseName} onChange={(v) => setDraft({ ...draft, courseName: v })} />
              <Field label="Teacher" value={draft.teacher} onChange={(v) => setDraft({ ...draft, teacher: v })} />
            </div>
            <div className="mt-4">
              <AdminButton onClick={() => void addClass()}>
                <Plus className="h-4 w-4" /> Add class
              </AdminButton>
            </div>
          </Card>
        </>
      ) : null}
    </Panel>
  );
}
