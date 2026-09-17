import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { dbWrite, useClasses, useDirectory } from "@/lib/db";
import { DAY_ORDER } from "@/lib/types";
import type { ClassEntry } from "@/lib/types";
import { RoutineGrid } from "@/components/RoutineGrid";
import { AdminButton, Card, Field } from "./ui";

const emptyDraft = {
  day: "Saturday",
  startTime: "08:30 AM",
  endTime: "10:00 AM",
  courseCode: "",
  courseName: "",
  teacher: "",
  room: "",
};

/** Edits the classes of one routine version, one section at a time. */
export function VersionEditor({
  versionId,
  label,
  onClose,
}: {
  versionId: string;
  label: string;
  onClose: () => void;
}) {
  const { directory } = useDirectory(versionId);
  const batches = Object.keys(directory).sort((a, b) => Number(a) - Number(b));
  const [batch, setBatch] = useState<string | null>(null);
  const activeBatch = batch && batches.includes(batch) ? batch : (batches[0] ?? null);
  const sections = activeBatch ? (directory[activeBatch] ?? []) : [];
  const [section, setSection] = useState<string | null>(null);
  const activeSection =
    section && sections.includes(section) ? section : (sections[0] ?? null);
  const { classes } = useClasses(versionId, activeBatch ?? "", activeSection ?? "");
  const [edits, setEdits] = useState<Record<string, Partial<ClassEntry>>>({});
  const [draft, setDraft] = useState(emptyDraft);

  const valueOf = (entry: ClassEntry, key: keyof ClassEntry) =>
    String((edits[entry.id]?.[key] ?? entry[key] ?? "") as string);

  const change = (id: string, key: keyof ClassEntry, value: string) =>
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));

  const saveRow = async (entry: ClassEntry) => {
    if (!activeBatch || !activeSection) return;
    const patch = edits[entry.id] ?? {};
    const merged = { ...entry, ...patch };
    await dbWrite.saveClass(versionId, activeBatch, activeSection, {
      ...merged,
      teacherInitials: (merged.teacher as string) || merged.teacherInitials || null,
    });
    setEdits((prev) => {
      const next = { ...prev };
      delete next[entry.id];
      return next;
    });
    toast.success("Class updated.");
  };

  const addClass = async () => {
    if (!activeBatch || !activeSection) return;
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

  return (
    <Card className="mt-4 space-y-4 border-primary/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Editing {label}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pick a batch and section, then edit its classes. Changes save straight into
            this version.
          </p>
        </div>
        <AdminButton variant="ghost" onClick={onClose}>
          Close editor
        </AdminButton>
      </div>

      {batches.length === 0 ? (
        <p className="text-sm text-muted-foreground">This version has no classes yet.</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <div className="flex flex-col gap-2">
              <label htmlFor="version-batch" className="text-sm font-medium">
                Batch
              </label>
              <select
                id="version-batch"
                value={activeBatch ?? ""}
                onChange={(event) => {
                  setBatch(event.target.value);
                  setSection(null);
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                {batches.map((item) => (
                  <option key={item} value={item}>
                    Batch {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="version-section" className="text-sm font-medium">
                Section
              </label>
              <select
                id="version-section"
                value={activeSection ?? ""}
                onChange={(event) => setSection(event.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                {sections.map((item) => (
                  <option key={item} value={item}>
                    Section {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {classes.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Student view of batch {activeBatch} section {activeSection}.
              </p>
              <RoutineGrid classes={classes} />
            </div>
          ) : null}

          <div className="space-y-3">
            {classes.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-border p-3">
                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  <label className="block text-sm">
                    <span className="font-medium">Day</span>
                    <select
                      value={valueOf(entry, "day")}
                      onChange={(event) => change(entry.id, "day", event.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    >
                      {DAY_ORDER.map((day: string) => (
                        <option key={day}>{day}</option>
                      ))}
                    </select>
                  </label>
                  <Field
                    label="Start"
                    value={valueOf(entry, "startTime")}
                    onChange={(v) => change(entry.id, "startTime", v)}
                  />
                  <Field
                    label="End"
                    value={valueOf(entry, "endTime")}
                    onChange={(v) => change(entry.id, "endTime", v)}
                  />
                  <Field
                    label="Room"
                    value={valueOf(entry, "room")}
                    onChange={(v) => change(entry.id, "room", v)}
                  />
                  <Field
                    label="Course code"
                    value={valueOf(entry, "courseCode")}
                    onChange={(v) => change(entry.id, "courseCode", v)}
                  />
                  <Field
                    label="Course name"
                    value={valueOf(entry, "courseName")}
                    onChange={(v) => change(entry.id, "courseName", v)}
                  />
                  <Field
                    label="Teacher"
                    value={valueOf(entry, "teacher")}
                    onChange={(v) => change(entry.id, "teacher", v)}
                  />
                  <Field
                    label="Lab group"
                    value={valueOf(entry, "labSection")}
                    onChange={(v) =>
                      change(entry.id, "labSection", v.trim().toUpperCase())
                    }
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <AdminButton onClick={() => void saveRow(entry)}>
                    <Save className="h-4 w-4" /> Save
                  </AdminButton>
                  <AdminButton
                    variant="danger"
                    onClick={() =>
                      void dbWrite.deleteClass(
                        versionId,
                        activeBatch ?? "",
                        activeSection ?? "",
                        entry.id,
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </AdminButton>
                </div>
              </div>
            ))}
            {classes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No classes in this section yet.
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-dashed border-border p-3">
            <h4 className="text-sm font-semibold">Add a class</h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
            <div className="mt-3">
              <AdminButton onClick={() => void addClass()}>
                <Plus className="h-4 w-4" /> Add class
              </AdminButton>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
