"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  UploadCloud,
  ChevronDown,
  FileText,
  X,
  ArrowRight,
  Search,
  Plus,
  Download,
  RefreshCw,
  Pencil,
  Trash2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { useTeachers, dbWrite, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { formatDeptName } from "@/lib/departments";
import type { Teacher } from "@/lib/types";
import type { AdminRole } from "@/lib/auth";
import { auth } from "@/lib/firebase";

const DEPT_COLORS: Record<string, string> = {
  CSE: "#7c3aed",
  SWE: "#2563eb",
  EEE: "#d97706",
  FNB: "#16a34a",
  THM: "#db2777",
};

function getDeptColor(dept?: string): string {
  if (!dept) return "#64748b";
  const u = dept.toUpperCase().trim();
  return DEPT_COLORS[u] || "#64748b";
}

function getAvatarInitials(name?: string): string {
  if (!name) return "FA";
  const cleaned = name.replace(/^(mr|ms|mrs|dr|prof|professor|md)\.?\s+/i, "");
  const parts = cleaned.trim().split(/\s+/).slice(0, 2);
  const initials = parts.map((w) => w.charAt(0)).join("").toUpperCase();
  return initials || "FA";
}

function isBadPhone(phone?: string): boolean {
  if (!phone) return false;
  return /e\+/i.test(phone);
}

export function FacultyPanel({ role }: { role: AdminRole }) {
  const { teachers, loading } = useTeachers();
  const { departments: allDepartments } = useDepartments();
  const departments = useMemo(() => {
    return allDepartments.filter(
      (d) => role.fullControl || role.departments?.includes(d.id)
    );
  }, [allDepartments, role]);

  // Filtering & Pagination
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [shown, setShown] = useState(25);

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  // Deletion confirm states (3-second window)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const bulkDeleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Import State
  const [uploadDept, setUploadDept] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state
  const [syncing, setSyncing] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFac, setEditingFac] = useState<Teacher | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    designation: "",
    email: "",
    number: "",
    initial: "",
    department: "",
  });
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    initial?: string;
  }>({});

  // Department counts
  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of teachers) {
      if (t.department) {
        counts[t.department] = (counts[t.department] || 0) + 1;
      }
    }
    return counts;
  }, [teachers]);

  // Filtered list
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchesDept = !filterDept || t.department === filterDept;
      if (!matchesDept) return false;
      if (!s) return true;
      const combined = `${t.name || ""} ${t.initial || ""} ${t.email || ""}`.toLowerCase();
      return combined.includes(s);
    });
  }, [teachers, search, filterDept]);

  const visibleList = useMemo(() => {
    return filtered.slice(0, shown);
  }, [filtered, shown]);

  // Checkbox indeterminate state
  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      const numSelectedInFiltered = filtered.filter((f) =>
        selectedIds.has(f.id)
      ).length;
      const isAllChecked =
        filtered.length > 0 && numSelectedInFiltered === filtered.length;
      const isIndeterminate =
        numSelectedInFiltered > 0 && numSelectedInFiltered < filtered.length;
      selectAllCheckboxRef.current.checked = isAllChecked;
      selectAllCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [selectedIds, filtered]);

  // Modal Escape Key Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalOpen) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  // Auto-fill default department for import if only 1 dept
  useEffect(() => {
    if (departments.length > 0 && !uploadDept) {
      setUploadDept(departments[0].id);
    }
  }, [departments, uploadDept]);

  // Selection handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const next = new Set(selectedIds);
      filtered.forEach((f) => next.add(f.id));
      setSelectedIds(next);
    } else {
      const next = new Set(selectedIds);
      filtered.forEach((f) => next.delete(f.id));
      setSelectedIds(next);
    }
  };

  // CSV Export helper
  const exportCsv = (rows: Teacher[], filename: string) => {
    if (!rows.length) {
      toast.info("Nothing to export");
      return;
    }
    const headers = ["Name", "Designation", "Email", "Phone", "Initial", "Department"];
    const escapeVal = (v: any) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      headers.join(","),
      ...rows.map((f) =>
        [
          f.name || "",
          f.designation || "",
          f.email || "",
          f.number || "",
          f.initial || "",
          f.department || "",
        ]
          .map(escapeVal)
          .join(",")
      ),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 500);
    toast.success(`Exported ${rows.length} faculty`);
  };

  // Sync missing designations
  const handleSyncDesignations = async () => {
    setSyncing(true);
    let updatedCount = 0;
    try {
      let updatedTeachers = [...teachers];
      for (const dept of departments) {
        const needsSync = updatedTeachers.some(
          (t) => t.department === dept.id && !t.designation
        );
        if (!needsSync) continue;

        toast.info(`Fetching designations for ${formatDeptName(dept)}...`);
        const res = await fetch(`/api/scrape-designations?dept=${dept.id}`);
        if (!res.ok) continue;

        const { faculties } = await res.json();
        if (!faculties || !Array.isArray(faculties)) continue;

        updatedTeachers = updatedTeachers.map((t) => {
          if (t.department === dept.id && !t.designation) {
            let cleaned = (t.name || "").toLowerCase();
            const prefixes = [
              "mr.", "ms.", "dr.", "prof.", "professor", "md.",
              "mr ", "ms ", "dr ", "prof ", "md "
            ];
            let removed = true;
            while (removed) {
              removed = false;
              for (const prefix of prefixes) {
                if (cleaned.startsWith(prefix)) {
                  cleaned = cleaned.substring(prefix.length).trim();
                  removed = true;
                }
              }
            }
            const normalizedTargetName = cleaned.replace(/[^a-z0-9]/g, "");

            const match = faculties.find((f: any) =>
              f.normalizedName?.includes(normalizedTargetName) ||
              normalizedTargetName.includes(f.normalizedName)
            );

            if (match && match.designation) {
              updatedCount++;
              return { ...t, designation: match.designation };
            }
          }
          return t;
        });
      }

      if (updatedCount > 0) {
        await dbWrite.saveTeachers(updatedTeachers);
        toast.success(`Synced and added designations for ${updatedCount} faculties.`);
      } else {
        toast.info("No missing designations could be found on the website.");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to sync designations."));
    } finally {
      setSyncing(false);
    }
  };

  // File selection & validation
  const validateAndSetFile = (f: File | null) => {
    setFileError("");
    if (!f) {
      setSelectedFile(null);
      return;
    }
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      setFileError("Only XLSX or CSV files are allowed.");
      setSelectedFile(null);
      return;
    }
    if (f.size > 10 * 1048576) {
      setFileError("That file is larger than 10 MB.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(f);
  };

  // Upload handler
  const handleUpload = async () => {
    if (!selectedFile || !uploadDept) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", selectedFile);

      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/process-faculty", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body,
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const { teachers: parsedTeachers } = await res.json();
      if (!parsedTeachers || parsedTeachers.length === 0) {
        throw new Error("No valid faculty data found in file");
      }

      const enrichedTeachers = parsedTeachers.map((t: any) => ({
        ...t,
        department: uploadDept || t.department || "",
      }));

      await dbWrite.saveTeachers(enrichedTeachers);
      toast.success(`Import finished: ${enrichedTeachers.length} faculty added`);
      setSelectedFile(null);
      setFileError("");
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Import failed. Check the file and try again."));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Individual deletion with 3-second confirm
  const handleDeleteClick = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = setTimeout(() => {
        setConfirmDeleteId(null);
      }, 3000);
      return;
    }

    if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    setConfirmDeleteId(null);

    try {
      await dbWrite.deleteTeachers([id]);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.success("Faculty removed");
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not remove faculty."));
    }
  };

  // Bulk deletion with 3-second confirm
  const handleBulkDeleteClick = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    if (!confirmBulkDelete) {
      setConfirmBulkDelete(true);
      if (bulkDeleteTimerRef.current) clearTimeout(bulkDeleteTimerRef.current);
      bulkDeleteTimerRef.current = setTimeout(() => {
        setConfirmBulkDelete(false);
      }, 3000);
      return;
    }

    if (bulkDeleteTimerRef.current) clearTimeout(bulkDeleteTimerRef.current);
    setConfirmBulkDelete(false);

    try {
      await dbWrite.deleteTeachers(ids);
      setSelectedIds(new Set());
      toast.success(`${ids.length} faculty removed`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not remove selected faculty."));
    }
  };

  // Modal open
  const openAddModal = () => {
    setEditingFac(null);
    setFormData({
      name: "",
      designation: "",
      email: "",
      number: "",
      initial: "",
      department: filterDept || (departments[0]?.id || "CSE"),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (fac: Teacher) => {
    setEditingFac(fac);
    setFormData({
      name: fac.name || "",
      designation: fac.designation || "",
      email: fac.email || "",
      number: fac.number || "",
      initial: fac.initial || "",
      department: fac.department || departments[0]?.id || "CSE",
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Modal submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = formData.name.trim();
    const email = formData.email.trim();
    const initial = formData.initial.trim().toUpperCase();
    const department = formData.department;

    const errors: typeof formErrors = {};

    if (!name) {
      errors.name = "Enter the faculty name.";
    }

    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      errors.email = "Enter a valid email.";
    }

    if (!initial) {
      errors.initial = "Enter the initial.";
    } else {
      const duplicate = teachers.find(
        (f) =>
          f.initial?.toUpperCase() === initial &&
          f.department === department &&
          f.id !== editingFac?.id
      );
      if (duplicate) {
        errors.initial = `Already used by ${duplicate.name}.`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const record: Teacher = {
      ...(editingFac || {}),
      id: editingFac?.id || Date.now().toString(),
      name,
      designation: formData.designation.trim(),
      email,
      number: formData.number.trim(),
      initial,
      department,
    };

    try {
      const nextList = editingFac
        ? teachers.map((t) => (t.id === editingFac.id ? record : t))
        : [record, ...teachers];
      await dbWrite.saveTeachers(nextList);
      setModalOpen(false);
      toast.success(editingFac ? "Faculty updated" : "Faculty added");
    } catch (err: any) {
      toast.error("Could not save. Try again.");
    }
  };

  return (
    <>
      <h1>Faculty information</h1>
      <p className="lead">
        Manage faculty profiles, aliases and automated schedules. Import from Excel or PDF.
      </p>

      <div className="diu-fac-lay">
        {/* Left Side Column */}
        <div className="diu-fac-side">
          {/* Card 1: Import */}
          <section className="diu-fac-cd">
            <span className="diu-fac-ic2">
              <UploadCloud className="w-5 h-5" />
            </span>
            <h2>Import faculty data</h2>
            <p className="diu-fac-d">
              Upload an XLSX or CSV file with faculty names and initials.
            </p>

            <div className="diu-fac-fg">
              <label htmlFor="idp">Department</label>
              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  id="idp"
                  value={uploadDept}
                  onChange={(e) => setUploadDept(e.target.value)}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {formatDeptName(d)}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </div>

            <div
              className={`diu-fac-dz ${isDragging ? "on" : ""}`}
              id="dz"
              tabIndex={0}
              role="button"
              aria-label="Choose a file to import"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) validateAndSetFile(f);
              }}
            >
              <b>Drop a file or click to browse</b>
              <small>XLSX or CSV, up to 10 MB</small>
            </div>

            <input
              type="file"
              id="fi"
              ref={fileInputRef}
              accept=".xlsx,.xls,.csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) validateAndSetFile(f);
                e.target.value = "";
              }}
            />

            {selectedFile && (
              <div className="diu-fac-fc">
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>{selectedFile.name}</span>
                <button
                  type="button"
                  onClick={() => validateAndSetFile(null)}
                  aria-label="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {fileError && <p className="diu-fac-er">{fileError}</p>}

            <button
              className="diu-fac-bt p w"
              id="imp"
              disabled={!selectedFile || !uploadDept || uploading}
              onClick={handleUpload}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  Importing…
                </>
              ) : (
                "Import faculty"
              )}
            </button>
          </section>

          {/* Card 2: Identity Resolution */}
          <section className="diu-fac-cd">
            <h2>Identity resolution</h2>
            <p className="diu-fac-d">
              When a routine refers to initials, the system maps them automatically to the full name you upload here.
            </p>
            <div className="diu-fac-map">
              <span className="diu-fac-ci">AAK</span>
              <ArrowRight />
              <span className="diu-fac-nm">Md. Abbas Ali Khan</span>
            </div>
          </section>
        </div>

        {/* Right Section: Faculty List */}
        <section className="diu-fac-cd" id="lst">
          {/* Toolbar */}
          <div className="diu-fac-tb">
            <label className="diu-fac-sf">
              <Search />
              <input
                id="fq"
                type="search"
                placeholder="Search faculty name or initial"
                aria-label="Search faculty"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShown(25);
                }}
              />
            </label>
            <div className="diu-fac-sw">
              <select
                className="diu-fac-sl"
                id="fd"
                aria-label="Department filter"
                value={filterDept}
                onChange={(e) => {
                  setFilterDept(e.target.value);
                  setShown(25);
                }}
              >
                <option value="">All departments ({departments.length})</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {formatDeptName(d)} ({deptCounts[d.id] || 0})
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
          </div>

          {/* Actions Bar */}
          <div className="diu-fac-ac">
            <button
              className="diu-fac-bt p diu-fac-add-btn"
              id="add"
              onClick={openAddModal}
            >
              <Plus />
              Add faculty
            </button>
            <button
              className="diu-fac-bt"
              id="exp"
              onClick={() => exportCsv(filtered, "faculty.csv")}
            >
              <Download />
              Export CSV
            </button>
            <button
              className="diu-fac-bt"
              id="syn"
              title="Sync missing designations"
              disabled={syncing}
              onClick={handleSyncDesignations}
            >
              {syncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>
                Sync
                <span className="diu-fac-lgx"> missing designations</span>
                <span className="diu-fac-smx"> designations</span>
              </span>
            </button>
            <label className="diu-fac-ck">
              <input
                type="checkbox"
                className="diu-fac-cb"
                id="all"
                ref={selectAllCheckboxRef}
                onChange={handleSelectAll}
              />
              <span id="alt">Select all ({filtered.length})</span>
            </label>
          </div>

          {/* Table Header */}
          <div className="diu-fac-lh">
            <span></span>
            <span>Name &amp; details</span>
            <span>Initial</span>
            <span>Dept</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>

          {/* Rows */}
          <div id="rows">
            {loading ? (
              <div className="diu-fac-em">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-2" />
                <p>Loading faculty list...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="diu-fac-em">
                <b>No faculty found</b>
                {search || filterDept
                  ? "Try a different search or department."
                  : "Import a file or add faculty to get started."}
              </div>
            ) : (
              visibleList.map((fac) => {
                const on = selectedIds.has(fac.id);
                const dc = getDeptColor(fac.department);
                const bp = isBadPhone(fac.number);
                const avatar = getAvatarInitials(fac.name);

                return (
                  <div
                    key={fac.id}
                    className={`diu-fac-row ${on ? "sel" : ""}`}
                    style={{ "--dc": dc } as React.CSSProperties}
                  >
                    <input
                      type="checkbox"
                      className="diu-fac-cb"
                      checked={on}
                      onChange={() => handleToggleSelect(fac.id)}
                      aria-label={`Select ${fac.name}`}
                    />

                    <div className="diu-fac-pn">
                      <span className="diu-fac-av">{avatar}</span>
                      <div>
                        <b>
                          {fac.name}
                          {fac.designation ? (
                            <span className="diu-fac-des">{fac.designation}</span>
                          ) : (
                            <span className="diu-fac-des wn">No designation</span>
                          )}
                        </b>
                        <small>
                          {[
                            fac.email,
                            bp ? (
                              <span key="bp" className="diu-fac-pl wn">
                                <AlertTriangle className="w-3 h-3 inline mr-1" />
                                Check phone
                              </span>
                            ) : (
                              fac.number
                            ),
                          ]
                            .filter(Boolean)
                            .map((item, idx) => (
                              <span key={idx}>
                                {idx > 0 && " · "}
                                {item}
                              </span>
                            ))}
                        </small>
                      </div>
                    </div>

                    <span className="diu-fac-ini">{fac.initial || "—"}</span>

                    <span className="diu-fac-dp">
                      <i></i>
                      {fac.department || "—"}
                    </span>

                    <div className="diu-fac-rm">
                      <span className="diu-fac-mob">
                        <span className="diu-fac-ini">{fac.initial || "—"}</span>
                      </span>
                      <span className="diu-fac-mob diu-fac-dp">
                        <i></i>
                        {fac.department || "—"}
                      </span>
                      <div className="diu-fac-ac2">
                        <button
                          type="button"
                          className="diu-fac-rb"
                          onClick={() => openEditModal(fac)}
                          aria-label={`Edit ${fac.name}`}
                        >
                          <Pencil />
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`diu-fac-rb rd ${confirmDeleteId === fac.id ? "cf" : ""}`}
                          onClick={() => handleDeleteClick(fac.id)}
                          aria-label={`Remove ${fac.name}`}
                        >
                          <Trash2 />
                          {confirmDeleteId === fac.id ? "Confirm" : ""}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Show more button */}
          {filtered.length > shown && (
            <button
              type="button"
              className="diu-fac-bt diu-fac-mr"
              id="more"
              onClick={() => setShown((prev) => prev + 25)}
            >
              Show {Math.min(25, filtered.length - shown)} more
            </button>
          )}

          {/* Floating Sticky Selection Bar */}
          {selectedIds.size > 0 && (
            <div className="diu-fac-sel-bar" id="sbar">
              <b id="sct">{selectedIds.size} selected</b>
              <button
                type="button"
                id="sex"
                onClick={() => {
                  const selectedRows = teachers.filter((t) =>
                    selectedIds.has(t.id)
                  );
                  exportCsv(selectedRows, "faculty-selected.csv");
                }}
              >
                Export selected
              </button>
              <button
                type="button"
                className="d"
                id="srm"
                onClick={handleBulkDeleteClick}
              >
                {confirmBulkDelete
                  ? `Confirm remove ${selectedIds.size}`
                  : "Remove selected"}
              </button>
              <button
                type="button"
                id="scl"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Modal Dialog for Add / Edit */}
      {modalOpen && (
        <>
          <div
            className="diu-fac-msc"
            id="msc"
            onClick={() => setModalOpen(false)}
          />
          <div
            className="diu-fac-mo"
            id="mo"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mt"
          >
            <h2 id="mt">{editingFac ? "Edit faculty" : "Add faculty"}</h2>
            <form id="mf" noValidate onSubmit={handleFormSubmit}>
              <div className="diu-fac-g2">
                <div className="diu-fac-fg full">
                  <label htmlFor="fn1">Full name</label>
                  <input
                    className="diu-fac-in"
                    id="fn1"
                    autoComplete="off"
                    value={formData.name}
                    aria-invalid={!!formErrors.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (formErrors.name)
                        setFormErrors({ ...formErrors, name: undefined });
                    }}
                  />
                  {formErrors.name && (
                    <p className="diu-fac-er" id="e-fn1">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                <div className="diu-fac-fg full">
                  <label htmlFor="fds">Designation</label>
                  <input
                    className="diu-fac-in"
                    id="fds"
                    list="dsl"
                    placeholder="e.g. Lecturer"
                    value={formData.designation}
                    onChange={(e) =>
                      setFormData({ ...formData, designation: e.target.value })
                    }
                  />
                  <datalist id="dsl">
                    <option value="Lecturer" />
                    <option value="Lecturer (Senior Scale)" />
                    <option value="Assistant Professor" />
                    <option value="Associate Professor" />
                    <option value="Professor" />
                  </datalist>
                </div>

                <div className="diu-fac-fg">
                  <label htmlFor="fem">Email</label>
                  <input
                    className="diu-fac-in"
                    id="fem"
                    type="email"
                    placeholder="name.cse@diu.edu.bd"
                    value={formData.email}
                    aria-invalid={!!formErrors.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (formErrors.email)
                        setFormErrors({ ...formErrors, email: undefined });
                    }}
                  />
                  {formErrors.email && (
                    <p className="diu-fac-er" id="e-fem">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div className="diu-fac-fg">
                  <label htmlFor="fph">Phone</label>
                  <input
                    className="diu-fac-in"
                    id="fph"
                    inputMode="tel"
                    value={formData.number}
                    onChange={(e) =>
                      setFormData({ ...formData, number: e.target.value })
                    }
                  />
                </div>

                <div className="diu-fac-fg">
                  <label htmlFor="fin">Initial</label>
                  <input
                    className="diu-fac-in"
                    id="fin"
                    maxLength={6}
                    style={{ textTransform: "uppercase" }}
                    value={formData.initial}
                    aria-invalid={!!formErrors.initial}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        initial: e.target.value.toUpperCase(),
                      });
                      if (formErrors.initial)
                        setFormErrors({ ...formErrors, initial: undefined });
                    }}
                  />
                  {formErrors.initial && (
                    <p className="diu-fac-er" id="e-fin">
                      {formErrors.initial}
                    </p>
                  )}
                </div>

                <div className="diu-fac-fg">
                  <label htmlFor="fdp">Department</label>
                  <div className="diu-fac-sw">
                    <select
                      className="diu-fac-sl"
                      id="fdp"
                      value={formData.department}
                      onChange={(e) =>
                        setFormData({ ...formData, department: e.target.value })
                      }
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {formatDeptName(d)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </div>
                </div>
              </div>

              <div className="diu-fac-mf">
                <button
                  type="button"
                  className="diu-fac-bt"
                  id="mc"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="diu-fac-bt p">
                  Save
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </>
  );
}
