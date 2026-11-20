"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Trash2, X, Clock, MapPin, UserCheck, BookOpen } from "lucide-react";
import { dbWrite, useClasses, useDirectory } from "@/lib/db";
import { DAY_ORDER } from "@/lib/types";
import type { ClassEntry } from "@/lib/types";
import { RoutineGrid } from "@/components/RoutineGrid";
import "./admin-dashboard.css";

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
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
    toast.success("Class updated successfully.");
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
    toast.success("Class added to section.");
  };

  const removeClass = async (id: string) => {
    if (!activeBatch || !activeSection) return;
    await dbWrite.deleteClass(versionId, activeBatch, activeSection, id);
    setDeletingId(null);
    toast.success("Class deleted.");
  };

  return (
    <div className="diu-ver-editor-inner space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--bd)] pb-4">
        <div>
          <h3 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Editing {label}
          </h3>
          <p className="mt-1 text-xs text-[var(--mut)]">
            Pick a batch and section below to inspect or edit classes. All changes are saved into this version.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="diu-bt sm"
        >
          <X className="h-4 w-4" /> Close Editor
        </button>
      </div>

      {batches.length === 0 ? (
        <div className="py-6 text-center text-sm text-[var(--mut)]">
          This routine version has no extracted batches or sections yet.
        </div>
      ) : (
        <>
          {/* Batches Navigation */}
          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              Select Batch
            </span>
            <div className="diu-rtn-pill-group">
              {batches.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBatch(b);
                    setSection(null);
                  }}
                  className={`diu-rtn-pill-btn ${b === activeBatch ? "active" : ""}`}
                >
                  Batch {b}
                </button>
              ))}
            </div>
          </div>

          {/* Sections Navigation */}
          {sections.length > 0 && (
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Select Section
              </span>
              <div className="diu-rtn-pill-group">
                {sections.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSection(s)}
                    className={`diu-rtn-pill-btn ${s === activeSection ? "active" : ""}`}
                  >
                    Section {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Student Routine Preview Grid */}
          {classes.length > 0 && (
            <div className="rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--mut)] font-medium">
                <span>Student view · Batch {activeBatch} ({activeSection})</span>
                <span>{classes.length} classes scheduled</span>
              </div>
              <RoutineGrid classes={classes} />
            </div>
          )}

          {/* Class List & Inline Editors */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              Classes in Section {activeSection} ({classes.length})
            </h4>

            {classes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--bd)] p-6 text-center text-sm text-[var(--mut)]">
                No classes in section {activeSection} yet. Use the form below to add one.
              </div>
            ) : (
              classes.map((entry) => {
                const isDirty = Boolean(edits[entry.id]);
                const isDeleting = deletingId === entry.id;

                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[var(--bd)] bg-[var(--card-sub)] p-4 space-y-3 transition-colors"
                  >
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                      {/* Day */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Day</label>
                        <select
                          value={valueOf(entry, "day")}
                          onChange={(e) => change(entry.id, "day", e.target.value)}
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        >
                          {DAY_ORDER.map((day: string) => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                      </div>

                      {/* Start Time */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Start</label>
                        <input
                          type="text"
                          value={valueOf(entry, "startTime")}
                          onChange={(e) => change(entry.id, "startTime", e.target.value)}
                          placeholder="08:30 AM"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      {/* End Time */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">End</label>
                        <input
                          type="text"
                          value={valueOf(entry, "endTime")}
                          onChange={(e) => change(entry.id, "endTime", e.target.value)}
                          placeholder="10:00 AM"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      {/* Room */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Room</label>
                        <input
                          type="text"
                          value={valueOf(entry, "room")}
                          onChange={(e) => change(entry.id, "room", e.target.value)}
                          placeholder="KT-502"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      {/* Course Code */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Code</label>
                        <input
                          type="text"
                          value={valueOf(entry, "courseCode")}
                          onChange={(e) => change(entry.id, "courseCode", e.target.value)}
                          placeholder="SWE111"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-mono font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      {/* Course Name */}
                      <div className="space-y-1 lg:col-span-2">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Title</label>
                        <input
                          type="text"
                          value={valueOf(entry, "courseName")}
                          onChange={(e) => change(entry.id, "courseName", e.target.value)}
                          placeholder="Software Engineering Fundamentals"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>

                      {/* Teacher */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-[var(--mut)]">Teacher</label>
                        <input
                          type="text"
                          value={valueOf(entry, "teacher")}
                          onChange={(e) => change(entry.id, "teacher", e.target.value)}
                          placeholder="MNURS"
                          className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--sub)] px-2.5 text-xs font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                        />
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        {isDirty && (
                          <span className="text-xs font-semibold text-amber-500">
                            • Unsaved modifications
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => void saveRow(entry)}
                            className="diu-bt p sm"
                          >
                            <Save className="h-3.5 w-3.5" /> Save Row
                          </button>
                        )}

                        {isDeleting ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-[var(--mut)]">Confirm?</span>
                            <button
                              type="button"
                              onClick={() => void removeClass(entry.id)}
                              className="diu-bt cf sm"
                            >
                              Yes, Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="diu-bt sm"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(entry.id)}
                            className="diu-bt cf sm"
                            title="Delete this class"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add a class form */}
          <div className="rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[var(--ok)]" />
              <h4 className="text-sm font-bold text-[var(--fg)]">Add a Class to {activeSection}</h4>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Day</label>
                <select
                  value={draft.day}
                  onChange={(e) => setDraft({ ...draft, day: e.target.value })}
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                >
                  {DAY_ORDER.map((day: string) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Start Time</label>
                <input
                  type="text"
                  value={draft.startTime}
                  onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                  placeholder="08:30 AM"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">End Time</label>
                <input
                  type="text"
                  value={draft.endTime}
                  onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                  placeholder="10:00 AM"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Room</label>
                <input
                  type="text"
                  value={draft.room}
                  onChange={(e) => setDraft({ ...draft, room: e.target.value })}
                  placeholder="KT-502"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Course Code</label>
                <input
                  type="text"
                  value={draft.courseCode}
                  onChange={(e) => setDraft({ ...draft, courseCode: e.target.value })}
                  placeholder="SWE111"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs font-mono font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Course Title</label>
                <input
                  type="text"
                  value={draft.courseName}
                  onChange={(e) => setDraft({ ...draft, courseName: e.target.value })}
                  placeholder="Software Eng"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--mut)]">Teacher</label>
                <input
                  type="text"
                  value={draft.teacher}
                  onChange={(e) => setDraft({ ...draft, teacher: e.target.value })}
                  placeholder="TBA"
                  className="w-full h-9 rounded-lg border border-[var(--bd)] bg-[var(--card)] px-2.5 text-xs font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => void addClass()}
                className="diu-bt p sm"
              >
                <Plus className="h-4 w-4" /> Add Class to Section
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
