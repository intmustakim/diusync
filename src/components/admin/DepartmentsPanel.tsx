"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building2, Pencil, Plus, Trash2, Layers, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { dbWrite, useDepartments, useVersionsMeta } from "@/lib/db";
import { departmentSlug } from "@/lib/departments";
import "./admin-dashboard.css";

export function DepartmentsPanel() {
  const { departments } = useDepartments();
  const { versions } = useVersionsMeta();
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editShort, setEditShort] = useState("");

  const startEdit = (id: string, currentName: string, currentShort: string) => {
    setEditing(id);
    setConfirming(null);
    setEditName(currentName);
    setEditShort(currentShort);
  };

  const saveEdit = async (id: string, order?: number) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error("The department name cannot be empty.");
      return;
    }
    await dbWrite.saveDepartment(id, {
      name: trimmed,
      shortName: editShort.trim().toUpperCase() || trimmed.slice(0, 4).toUpperCase(),
      order: order ?? 0,
    });
    setEditing(null);
    toast.success("Department updated successfully.");
  };

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Type the department name first.");
      return;
    }
    const id = departmentSlug(shortName.trim() || trimmed);
    if (!id) {
      toast.error("That name cannot be used. Try letters and numbers.");
      return;
    }
    if (departments.some((item) => item.id === id)) {
      toast.error("A department with that short name already exists.");
      return;
    }
    await dbWrite.saveDepartment(id, {
      name: trimmed,
      shortName: shortName.trim().toUpperCase() || trimmed.slice(0, 4).toUpperCase(),
      order: departments.length,
    });
    setName("");
    setShortName("");
    toast.success(`Department "${trimmed}" added.`);
  };

  const remove = async (id: string) => {
    await dbWrite.deleteDepartment(id);
    await dbWrite.clearActiveVersion(id);
    setConfirming(null);
    toast.success("Department removed.");
  };

  return (
    <div className="diu-admin-wrap diu-departments-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Departments</h1>
            <p className="diu-lead-sub">
              Manage departments that publish class or exam routines. Students search and select their routine by department.
            </p>
          </div>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Departments</small>
          <b>{departments.length}</b>
          <span>Configured departments</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Total Routine Uploads</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">{versions.length}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Active
            </span>
          </div>
          <span>Preserved versions</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Routine Scope</small>
          <b>Class & Exam</b>
          <span>Multi-format support</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Department Engine</small>
          <b>Dynamic Routing</b>
          <span>Automated matching</span>
        </div>
      </div>

      {/* Add Department Card */}
      <div className="diu-card p-6 mt-6">
        <h2 className="text-base font-bold text-[var(--fg)] tracking-tight mb-1">
          Add New Department
        </h2>
        <p className="text-xs text-[var(--mut)] mb-4">
          Enter the official department title and its standardized 3-4 letter university code.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-3 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Department Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Computer Science and Engineering"
              className="w-full h-11 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-sm text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Short Code</label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value.toUpperCase())}
              placeholder="e.g. CSE"
              className="w-full h-11 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-sm font-mono font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <button
            type="button"
            onClick={() => void add()}
            className="diu-bt p h-11"
          >
            <Plus className="h-4 w-4" /> Add Department
          </button>
        </div>
      </div>

      {/* Departments List */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Registered Departments ({departments.length})
          </h2>
          <span className="text-xs text-[var(--mut)]">
            Ordered by priority in routine selector
          </span>
        </div>

        {departments.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
              <Building2 className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">No departments configured yet</h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                Add your first academic department using the form above to begin publishing routines.
              </p>
            </div>
          </div>
        ) : (
          <div className="diu-ver-list">
            {departments.map((item) => {
              const count = versions.filter(
                (version) => (version.department ?? "swe") === item.id,
              ).length;
              const isEditing = editing === item.id;
              const isConfirming = confirming === item.id;

              return (
                <div key={item.id} className="diu-ver-item">
                  <div className="diu-ver-top">
                    <div className="min-w-0">
                      <div className="diu-ver-title">
                        <span className="diu-rtn-dept-chip active" style={{ height: "26px", fontSize: "12px", padding: "0 10px" }}>
                          {item.shortName || item.id}
                        </span>
                        <span className="text-[var(--fg)]">{item.name}</span>
                      </div>

                      <div className="diu-ver-tags">
                        <span className="diu-rtn-tag">
                          <Layers className="h-3.5 w-3.5" />
                          {count} routine {count === 1 ? "version" : "versions"}
                        </span>
                        <span className="text-xs text-[var(--mut)] font-mono">
                          id: {item.id}
                        </span>
                      </div>
                    </div>

                    <div className="diu-ver-actions">
                      <button
                        type="button"
                        onClick={() => startEdit(item.id, item.name, item.shortName || "")}
                        className={`diu-bt sm ${isEditing ? "active" : ""}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        {isEditing ? "Close" : "Edit"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirming(item.id)}
                        className="diu-bt cf sm"
                        title="Remove department"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {isEditing && (
                    <div className="mt-4 pt-4 border-t border-[var(--bd)] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[var(--mut)]">Department Full Name</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-[var(--mut)]">Short Code</label>
                          <input
                            type="text"
                            value={editShort}
                            onChange={(e) => setEditShort(e.target.value.toUpperCase())}
                            className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs font-mono font-bold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void saveEdit(item.id, item.order)}
                          className="diu-bt p sm"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="diu-bt sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Confirm Delete Banner */}
                  {isConfirming && (
                    <div className="diu-ver-confirm">
                      <p>
                        Remove <strong>{item.name}</strong>? Existing routines remain in the archive, but students will no longer see this department in the search selector.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void remove(item.id)}
                          className="diu-bt cf sm"
                        >
                          Yes, Remove Department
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
