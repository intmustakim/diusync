"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  Clock,
  MapPin,
  UserCheck,
  Calendar,
  Layers,
  ChevronDown,
} from "lucide-react";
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
import "./admin-dashboard.css";
import { detectConflicts } from "@/lib/routine-build";
import { DAY_ORDER } from "@/lib/types";
import type { ClassEntry } from "@/lib/types";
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

function getDayShort(day: string): string {
  const d = day.trim().toLowerCase();
  if (d.startsWith("sat")) return "SAT";
  if (d.startsWith("sun")) return "SUN";
  if (d.startsWith("mon")) return "MON";
  if (d.startsWith("tue")) return "TUE";
  if (d.startsWith("wed")) return "WED";
  if (d.startsWith("thu")) return "THU";
  if (d.startsWith("fri")) return "FRI";
  return day.slice(0, 3).toUpperCase();
}

export function RoutineManagerPanel({ role }: { role: AdminRole }) {
  const { departments: allDepartments } = useDepartments();
  const departments = allDepartments.filter(
    (d) => role.fullControl || role.departments?.includes(d.id)
  );
  const [departmentId, setDepartmentId] = useState<string | null>(null);

  const department = findDepartment(departments, departmentId);
  const { versionId } = useActiveVersionId(department.id);
  const { versions } = useVersionsMeta(department.id);
  const { directory } = useDirectory(versionId);

  const batches = useMemo(() => {
    return Object.keys(directory).sort((a, b) => Number(a) - Number(b));
  }, [directory]);

  const [batch, setBatch] = useState<string | null>(null);
  const activeBatch = batch ?? batches[0] ?? null;

  const sections = useMemo(() => {
    return activeBatch ? directory[activeBatch] ?? [] : [];
  }, [activeBatch, directory]);

  const [section, setSection] = useState<string | null>(null);
  const activeSection =
    section && sections.includes(section) ? section : sections[0] ?? null;

  const { classes } = useClasses(
    versionId,
    activeBatch ?? "",
    activeSection ?? ""
  );

  const [draft, setDraft] = useState(emptyDraft);
  const [newSection, setNewSection] = useState("");
  const [isAddingSection, setIsAddingSection] = useState(false);

  // Search & Day filtering for classes
  const [dayFilter, setDayFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Inline editing state for classes
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<ClassEntry>>({});

  // Deletion confirmations
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);
  const [deleteClassTimer, setDeleteClassTimer] = useState<NodeJS.Timeout | null>(null);

  const [confirmDeleteSection, setConfirmDeleteSection] = useState<boolean>(false);
  const [deleteSectionTimer, setDeleteSectionTimer] = useState<NodeJS.Timeout | null>(null);

  // Conflicts detection
  const conflicts = useMemo(() => detectConflicts(classes), [classes]);
  const conflictMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const c of conflicts) {
      if (c.a?.id) map[c.a.id] = true;
      if (c.b?.id) map[c.b.id] = true;
    }
    return map;
  }, [conflicts]);

  const activeVersion = versions.find((v) => v.id === versionId);
  const activeVersionLabel = activeVersion?.semester || activeVersion?.id || "Live";

  // Filtered classes list
  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchDay = dayFilter === "All" || c.day === dayFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        c.courseCode?.toLowerCase().includes(q) ||
        c.courseName?.toLowerCase().includes(q) ||
        c.room?.toLowerCase().includes(q) ||
        (c.teacher || c.teacherInitials || "").toLowerCase().includes(q);
      return matchDay && matchQuery;
    });
  }, [classes, dayFilter, searchQuery]);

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

  const handleStartEdit = (entry: ClassEntry) => {
    setEditingClassId(entry.id);
    setEditDraft({
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
      courseCode: entry.courseCode,
      courseName: entry.courseName,
      teacher: entry.teacher || entry.teacherInitials || "",
      room: entry.room,
    });
  };

  const handleSaveEdit = async (classId: string) => {
    if (!versionId || !activeBatch || !activeSection) return;
    await dbWrite.saveClass(versionId, activeBatch, activeSection, {
      ...editDraft,
      id: classId,
      teacherInitials: editDraft.teacher,
    } as any);
    setEditingClassId(null);
    setEditDraft({});
    toast.success("Class updated.");
  };

  const handleDeleteClass = (e: React.MouseEvent, classId: string) => {
    e.stopPropagation();
    if (confirmDeleteClassId !== classId) {
      setConfirmDeleteClassId(classId);
      if (deleteClassTimer) clearTimeout(deleteClassTimer);
      const timer = setTimeout(() => {
        setConfirmDeleteClassId((curr) => (curr === classId ? null : curr));
      }, 3000);
      setDeleteClassTimer(timer);
      return;
    }

    if (deleteClassTimer) clearTimeout(deleteClassTimer);
    setConfirmDeleteClassId(null);
    if (!versionId || !activeBatch || !activeSection) return;
    void dbWrite.deleteClass(versionId, activeBatch, activeSection, classId);
    toast.success("Class removed.");
  };

  const handleDeleteSection = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmDeleteSection) {
      setConfirmDeleteSection(true);
      if (deleteSectionTimer) clearTimeout(deleteSectionTimer);
      const timer = setTimeout(() => {
        setConfirmDeleteSection(false);
      }, 3000);
      setDeleteSectionTimer(timer);
      return;
    }

    if (deleteSectionTimer) clearTimeout(deleteSectionTimer);
    setConfirmDeleteSection(false);
    if (!versionId || !activeBatch || !activeSection) return;
    void dbWrite.deleteSection(versionId, activeBatch, activeSection);
    setSection(null);
    toast.success(`Section ${activeSection} deleted.`);
  };

  if (departments.length === 0) {
    return (
      <>
        <h1>Routine Manager</h1>
        <p className="diu-rtn-lead">Access restricted or no departments configured.</p>
        <section className="diu-card" style={{ marginTop: 28 }}>
          <div className="diu-doc-em">
            <b>No department access</b>
            You do not have permission to manage routines for any department.
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3">
        <div>
          <h1>Routine Manager</h1>
          <p className="diu-rtn-lead">
            Editing the live {department.name} routine ({activeVersionLabel}). Changes appear publicly straight away.
          </p>
        </div>
        {versionId && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="diu-doc-pl ok">Live Routine</span>
            <span className="diu-doc-pl">{activeVersionLabel}</span>
          </div>
        )}
      </div>

      {/* Department Chips Selector (1:1 with Dashboard) */}
      <div className="diu-rtn-dept-bar" role="tablist" aria-label="Departments">
        {departments.map((d) => {
          const isSelected = d.id === department.id;
          return (
            <button
              key={d.id}
              role="tab"
              aria-pressed={isSelected}
              onClick={() => {
                setDepartmentId(d.id);
                setBatch(null);
                setSection(null);
              }}
            >
              {d.id.toUpperCase()}
            </button>
          );
        })}
      </div>
      <div className="diu-rtn-dn">
        Showing <b>{department.name} ({department.id.toUpperCase()})</b>
      </div>

      {!versionId ? (
        <section className="diu-card" style={{ marginTop: 24 }}>
          <div className="diu-doc-em">
            <b>No routine live for {department.name} yet</b>
            <p className="mt-2 text-sm text-[var(--mut)]">
              Upload an official routine document for this department to publish the first version.
            </p>
            <div className="mt-5">
              <Link href="/main/system/documents" className="diu-bt p">
                Upload routine document
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Quick Stats Grid (1:1 with Dashboard Cards) */}
          <div className="diu-rtn-stat-grid">
            <div className="diu-rtn-stat-card">
              <div className="val">{activeVersionLabel}</div>
              <div className="lbl">
                <Calendar className="w-3.5 h-3.5" /> Active Semester
              </div>
            </div>

            <div className="diu-rtn-stat-card">
              <div className="val">{batches.length}</div>
              <div className="lbl">
                <Layers className="w-3.5 h-3.5" /> Total Batches
              </div>
            </div>

            <div className="diu-rtn-stat-card">
              <div className="val">{sections.length}</div>
              <div className="lbl">
                <Layers className="w-3.5 h-3.5" /> Sections in Batch {activeBatch || "—"}
              </div>
            </div>

            <div className="diu-rtn-stat-card">
              <div className="val">{classes.length}</div>
              <div className="lbl">
                <Clock className="w-3.5 h-3.5" /> Classes in Section {activeSection || "—"}
              </div>
            </div>
          </div>

          {/* Batch & Section Navigator Card */}
          <section className="diu-card" style={{ marginTop: 20 }}>
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-bold tracking-wider uppercase text-[var(--mut)]">
                  Select Batch
                </h3>
                <span className="text-xs text-[var(--mut)] font-semibold">
                  {batches.length} batches available
                </span>
              </div>
              <div className="diu-rtn-pill-group">
                {batches.map((item) => (
                  <button
                    key={item}
                    className="diu-rtn-pill-btn"
                    aria-pressed={item === activeBatch}
                    onClick={() => {
                      setBatch(item);
                      setSection(null);
                    }}
                  >
                    Batch {item}
                  </button>
                ))}
                {batches.length === 0 && (
                  <p className="text-sm text-[var(--mut)]">No batches found in routine.</p>
                )}
              </div>
            </div>

            {activeBatch && (
              <div className="mt-6 pt-5 border-t border-[var(--bd)]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-xs font-bold tracking-wider uppercase text-[var(--mut)]">
                    Sections in Batch {activeBatch}
                  </h3>
                  {activeSection && (
                    <button
                      className={`diu-bt cf text-xs h-8 px-3 ${
                        confirmDeleteSection ? "bg-[#d1242f] text-white" : ""
                      }`}
                      onClick={handleDeleteSection}
                      title={`Delete Section ${activeSection}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {confirmDeleteSection
                        ? `Confirm delete section ${activeSection}?`
                        : `Delete ${activeSection}`}
                    </button>
                  )}
                </div>

                <div className="diu-rtn-section-row">
                  {sections.map((item) => (
                    <button
                      key={item}
                      className="diu-rtn-pill-btn"
                      aria-pressed={item === activeSection}
                      onClick={() => setSection(item)}
                    >
                      Section {item}
                    </button>
                  ))}

                  {/* Add Section Input & Button */}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <input
                      value={newSection}
                      onChange={(e) => setNewSection(e.target.value.toUpperCase())}
                      placeholder="New Sec"
                      className="diu-rtn-section-input"
                      maxLength={10}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newSection.trim()) {
                          e.preventDefault();
                          const s = newSection.trim().toUpperCase();
                          void dbWrite.addSection(versionId, activeBatch, s);
                          setSection(s);
                          setNewSection("");
                          toast.success(`Section ${s} added.`);
                        }
                      }}
                    />
                    <button
                      className="diu-bt p text-xs h-[38px] px-3.5"
                      onClick={async () => {
                        if (!newSection.trim()) return;
                        const s = newSection.trim().toUpperCase();
                        await dbWrite.addSection(versionId, activeBatch, s);
                        setSection(s);
                        setNewSection("");
                        toast.success(`Section ${s} added.`);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Schedule Conflict Alert Banner */}
          {conflicts.length > 0 && (
            <div className="mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400">
              <div className="flex items-center gap-2.5 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                <span>
                  {conflicts.length} overlapping schedule conflict{conflicts.length > 1 ? "s" : ""} detected in this section
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-xs opacity-90 pl-6 list-disc">
                {conflicts.slice(0, 5).map((cf, idx) => (
                  <li key={idx}>
                    <b>{cf.reason}</b>: {cf.label} ({cf.a.courseCode} overlaps with {cf.b.courseCode})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeBatch && activeSection ? (
            <>
              {/* Classes List Card */}
              <section className="diu-card" style={{ marginTop: 20 }}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-extrabold tracking-tight">
                      Classes — Batch {activeBatch}, Section {activeSection}
                    </h2>
                    <span className="diu-doc-pl">
                      {classes.length} class{classes.length !== 1 ? "es" : ""}
                    </span>
                  </div>

                  {/* Search box */}
                  <label className="diu-doc-sf md:w-64">
                    <Search className="diu-admin-i text-[var(--mut)]" />
                    <input
                      type="search"
                      placeholder="Search code, teacher, room..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </label>
                </div>

                {/* Day Filter Chips */}
                <div className="diu-rtn-dept-bar" style={{ marginTop: 16 }}>
                  {["All", ...DAY_ORDER].map((d) => (
                    <button
                      key={d}
                      aria-pressed={dayFilter === d}
                      onClick={() => setDayFilter(d)}
                      className="text-xs h-9 px-3.5"
                    >
                      {d}
                    </button>
                  ))}
                </div>

                {/* Class Schedule Cards */}
                <div className="mt-4 space-y-2.5">
                  {filteredClasses.length === 0 ? (
                    <div className="diu-doc-em py-8">
                      <b>No classes found</b>
                      {classes.length === 0
                        ? "This section has no schedule entries yet. Add your first class below."
                        : "No classes match the selected day or search filter."}
                    </div>
                  ) : (
                    filteredClasses.map((entry) => {
                      const isConflict = conflictMap[entry.id];
                      const isEditing = editingClassId === entry.id;
                      const isConfirmDelete = confirmDeleteClassId === entry.id;
                      const facultyVal =
                        entry.teacher ||
                        (entry as any).teacherInitials ||
                        (entry as any).facultyCode ||
                        "";

                      if (isEditing) {
                        return (
                          <div
                            key={entry.id}
                            className="p-5 rounded-2xl border-2 border-[var(--acc)] bg-[var(--sub)]"
                          >
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <h4 className="font-bold text-sm">Edit Class</h4>
                              <div className="flex gap-2">
                                <button
                                  className="diu-bt p text-xs h-8 px-3"
                                  onClick={() => handleSaveEdit(entry.id)}
                                >
                                  <Check className="w-3.5 h-3.5" /> Save
                                </button>
                                <button
                                  className="diu-bt text-xs h-8 px-3"
                                  onClick={() => {
                                    setEditingClassId(null);
                                    setEditDraft({});
                                  }}
                                >
                                  <X className="w-3.5 h-3.5" /> Cancel
                                </button>
                              </div>
                            </div>

                            <div className="diu-rev-ff">
                              <div>
                                <label>Day</label>
                                <select
                                  className="diu-rev-in"
                                  value={editDraft.day || "Saturday"}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, day: e.target.value as any }))
                                  }
                                >
                                  {DAY_ORDER.map((d) => (
                                    <option key={d} value={d}>
                                      {d}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label>Start time</label>
                                <input
                                  type="time"
                                  className="diu-rev-in"
                                  value={editDraft.startTime || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, startTime: e.target.value }))
                                  }
                                />
                              </div>
                              <div>
                                <label>End time</label>
                                <input
                                  type="time"
                                  className="diu-rev-in"
                                  value={editDraft.endTime || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, endTime: e.target.value }))
                                  }
                                />
                              </div>
                              <div>
                                <label>Room</label>
                                <input
                                  type="text"
                                  className="diu-rev-in"
                                  value={editDraft.room || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, room: e.target.value }))
                                  }
                                />
                              </div>
                              <div>
                                <label>Course code</label>
                                <input
                                  type="text"
                                  className="diu-rev-in"
                                  value={editDraft.courseCode || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, courseCode: e.target.value }))
                                  }
                                />
                              </div>
                              <div>
                                <label>Course name</label>
                                <input
                                  type="text"
                                  className="diu-rev-in"
                                  value={editDraft.courseName || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, courseName: e.target.value }))
                                  }
                                />
                              </div>
                              <div>
                                <label>Teacher</label>
                                <input
                                  type="text"
                                  className="diu-rev-in"
                                  value={editDraft.teacher || ""}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({ ...p, teacher: e.target.value }))
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={entry.id}
                          className={`diu-rtn-class-card ${
                            isConflict ? "has-conflict" : ""
                          }`}
                        >
                          <div className="diu-rtn-class-left">
                            <span className="diu-rtn-day-badge">
                              {getDayShort(entry.day)}
                            </span>

                            <div className="diu-rtn-class-info">
                              <b>
                                {entry.courseCode}
                                {entry.courseName ? ` — ${entry.courseName}` : ""}
                                {entry.labSection ? ` (Lab ${entry.labSection})` : ""}
                              </b>
                              <small>
                                {entry.day} ·{" "}
                                {entry.startTime ? formatTime(entry.startTime) : "—"}
                                {" – "}
                                {entry.endTime ? formatTime(entry.endTime) : "—"}
                              </small>
                            </div>
                          </div>

                          <div className="diu-rtn-class-meta">
                            {entry.room && (
                              <span className="diu-rtn-tag room">
                                <MapPin className="w-3 h-3" />
                                {entry.room}
                              </span>
                            )}

                            {facultyVal && (
                              <span className="diu-rtn-tag teacher">
                                <UserCheck className="w-3 h-3" />
                                {facultyVal}
                              </span>
                            )}

                            {isConflict && (
                              <span className="diu-rtn-tag conflict">
                                <AlertTriangle className="w-3 h-3" />
                                Conflict
                              </span>
                            )}

                            <button
                              className="diu-doc-dx text-xs"
                              title="Edit class"
                              onClick={() => handleStartEdit(entry)}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              className={`diu-doc-dx text-xs ${
                                isConfirmDelete ? "cf" : ""
                              }`}
                              title="Delete class"
                              onClick={(e) => handleDeleteClass(e, entry.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {isConfirmDelete && "Confirm delete"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Add a Class Form Card */}
              <section className="diu-card" style={{ marginTop: 20 }}>
                <div className="diu-doc-dth">
                  <div>
                    <h3 className="text-xl font-extrabold tracking-tight">Add a class</h3>
                    <p className="text-sm text-[var(--mut)] mt-1">
                      Schedule a new class for Batch {activeBatch}, Section {activeSection}
                    </p>
                  </div>
                </div>

                <div className="diu-rev-ff" style={{ marginTop: 18 }}>
                  <div>
                    <label>Day</label>
                    <div className="diu-rev-sw">
                      <select
                        className="diu-rev-sl"
                        value={draft.day}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, day: e.target.value }))
                        }
                      >
                        {DAY_ORDER.map((d: string) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="diu-admin-i" />
                    </div>
                  </div>

                  <div>
                    <label>Start time</label>
                    <input
                      type="time"
                      className="diu-rev-in"
                      value={draft.startTime}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, startTime: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label>End time</label>
                    <input
                      type="time"
                      className="diu-rev-in"
                      value={draft.endTime}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, endTime: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label>Room (Class column)</label>
                    <input
                      type="text"
                      className="diu-rev-in"
                      placeholder="e.g. 101A or 713.0"
                      value={draft.room}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, room: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label>Course code</label>
                    <input
                      type="text"
                      className="diu-rev-in"
                      placeholder="e.g. SE121"
                      value={draft.courseCode}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, courseCode: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label>Course name</label>
                    <input
                      type="text"
                      className="diu-rev-in"
                      placeholder="e.g. Structured Programming"
                      value={draft.courseName}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, courseName: e.target.value }))
                      }
                    />
                  </div>

                  <div>
                    <label>Teacher initials / code</label>
                    <input
                      type="text"
                      className="diu-rev-in"
                      placeholder="e.g. MIS or SHN"
                      value={draft.teacher}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, teacher: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div style={{ marginTop: 20 }}>
                  <button className="diu-bt p" onClick={() => void addClass()}>
                    <Plus className="w-4 h-4" /> Add class
                  </button>
                </div>
              </section>
            </>
          ) : null}
        </>
      )}
    </>
  );
}
