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
  Pencil,
  Trash2,
  Loader2,
  BookOpen,
} from "lucide-react";
import { dbWrite, useDbValue, useDepartments } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { formatDeptName } from "@/lib/departments";

const DEPT_COLORS: Record<string, string> = {
  CSE: "#7c3aed",
  SWE: "#2563eb",
  EEE: "#d97706",
  FNB: "#16a34a",
  "F-B": "#16a34a",
  THM: "#db2777",
};

function getDeptColor(dept?: string): string {
  if (!dept) return "#64748b";
  const u = dept.toUpperCase().trim();
  return DEPT_COLORS[u] || "#64748b";
}

interface CourseItem {
  id: string; // `${dept}___${code}`
  code: string;
  name: string;
  department: string;
}

export function CoursesPanel() {
  const { departments, loading: deptsLoading } = useDepartments();
  const { data: allCoursesData, loading: coursesLoading } =
    useDbValue<Record<string, Record<string, string>>>("courses");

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

  // Bulk Paste State
  const [pasteText, setPasteText] = useState("");
  const [pasteDept, setPasteDept] = useState("");
  const [pasting, setPasting] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    department: "",
  });
  const [formErrors, setFormErrors] = useState<{
    code?: string;
    name?: string;
  }>({});

  // Auto-select initial department for imports
  useEffect(() => {
    if (departments.length > 0) {
      if (!uploadDept) setUploadDept(departments[0].id.toLowerCase());
      if (!pasteDept) setPasteDept(departments[0].id.toLowerCase());
    }
  }, [departments, uploadDept, pasteDept]);

  // Flatten courses into CourseItem list
  const allCoursesList: CourseItem[] = useMemo(() => {
    if (!allCoursesData) return [];
    const items: CourseItem[] = [];

    for (const [deptKey, mappings] of Object.entries(allCoursesData)) {
      if (!mappings || typeof mappings !== "object") continue;
      for (const [code, name] of Object.entries(mappings)) {
        if (!code || typeof name !== "string") continue;
        items.push({
          id: `${deptKey}___${code}`,
          code,
          name,
          department: deptKey,
        });
      }
    }

    // Sort by department, then course code
    return items.sort((a, b) => {
      const d = a.department.localeCompare(b.department);
      if (d !== 0) return d;
      return a.code.localeCompare(b.code);
    });
  }, [allCoursesData]);

  // Department counts
  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of allCoursesList) {
      const k = c.department.toLowerCase();
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }, [allCoursesList]);

  // Filtered list
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const fDept = filterDept.trim().toLowerCase();

    return allCoursesList.filter((item) => {
      if (fDept && item.department.toLowerCase() !== fDept) return false;
      if (!s) return true;
      const combined = `${item.code} ${item.name} ${item.department}`.toLowerCase();
      return combined.includes(s);
    });
  }, [allCoursesList, search, filterDept]);

  const visibleList = useMemo(() => {
    return filtered.slice(0, shown);
  }, [filtered, shown]);

  // Indeterminate state on select-all checkbox
  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      const numSelected = filtered.filter((f) => selectedIds.has(f.id)).length;
      const isAllChecked = filtered.length > 0 && numSelected === filtered.length;
      const isIndeterminate = numSelected > 0 && numSelected < filtered.length;
      selectAllCheckboxRef.current.checked = isAllChecked;
      selectAllCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [selectedIds, filtered]);

  // Escape key closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalOpen) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  // Selection toggle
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

  // CSV export helper
  const exportCsv = (rows: CourseItem[], filename = "courses.csv") => {
    if (!rows.length) {
      toast.info("Nothing to export");
      return;
    }
    const headers = ["Course Code", "Course Name", "Department"];
    const escapeVal = (v: any) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      headers.join(","),
      ...rows.map((f) =>
        [f.code || "", f.name || "", f.department.toUpperCase()]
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
    toast.success(`Exported ${rows.length} course mappings`);
  };

  // Individual deletion with 3s confirm window
  const handleDeleteClick = async (item: CourseItem) => {
    if (confirmDeleteId !== item.id) {
      setConfirmDeleteId(item.id);
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = setTimeout(() => {
        setConfirmDeleteId(null);
      }, 3000);
      return;
    }

    if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    setConfirmDeleteId(null);

    try {
      const deptKey = item.department.toLowerCase();
      const existingMappings = { ...(allCoursesData?.[deptKey] || {}) };
      delete existingMappings[item.code];
      await dbWrite.saveCourseMappings(deptKey, existingMappings);

      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      toast.success(`Deleted mapping for ${item.code}`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not delete course mapping."));
    }
  };

  // Bulk deletion with 3s confirm window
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
      const byDept: Record<string, string[]> = {};
      for (const id of ids) {
        const [dept, code] = id.split("___");
        if (!byDept[dept]) byDept[dept] = [];
        byDept[dept].push(code);
      }

      for (const [dept, codes] of Object.entries(byDept)) {
        const existingMappings = { ...(allCoursesData?.[dept] || {}) };
        for (const code of codes) {
          delete existingMappings[code];
        }
        await dbWrite.saveCourseMappings(dept, existingMappings);
      }

      setSelectedIds(new Set());
      toast.success(`${ids.length} course mappings removed`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not remove selected courses."));
    }
  };

  // Parse text CSV and save mappings
  const processCsvText = async (text: string, targetDept: string) => {
    if (!targetDept) {
      toast.error("Please select a target department first.");
      return;
    }

    const deptKey = targetDept.toLowerCase();
    const lines = text.split("\n");
    const newMappings: Record<string, string> = {
      ...(allCoursesData?.[deptKey] || {}),
    };
    let count = 0;

    const parseCsvLine = (line: string) => {
      const result = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          result.push(current);
          current = "";
        } else {
          current += char;
        }
      }
      result.push(current);
      return result;
    };

    for (const line of lines) {
      const parts = parseCsvLine(line.trim());
      if (parts.length < 2) continue;

      const codesStr = parts[0].trim().toUpperCase();
      const nameStr = parts[1].trim();
      if (!codesStr || codesStr === "COURSE CODE") continue;

      const codes = codesStr.split(/[\/\,]/);
      const names = nameStr.split(/[\/\,]/);

      for (let i = 0; i < codes.length; i++) {
        const rawCode = codes[i].trim();
        if (!rawCode) continue;

        const nameToUse = (names[i] || names[0] || nameStr).trim();
        const stripped = rawCode.replace(/[\s-]/g, "");
        const withHyphen = rawCode.replace(/\s+/g, "-");
        const withSpace = rawCode.replace(/-/g, " ");

        if (stripped) {
          newMappings[rawCode] = nameToUse;
          newMappings[stripped] = nameToUse;
          newMappings[withHyphen] = nameToUse;
          newMappings[withSpace] = nameToUse;

          const match = stripped.match(/^([A-Z]+)(\d+)$/);
          if (match) {
            newMappings[`${match[1]}-${match[2]}`] = nameToUse;
            newMappings[`${match[1]} ${match[2]}`] = nameToUse;
          }
          count++;
        }
      }
    }

    if (count > 0) {
      await dbWrite.saveCourseMappings(deptKey, newMappings);
      toast.success(`Imported ${count} mappings successfully for ${targetDept.toUpperCase()}.`);
      return true;
    } else {
      toast.error("No valid mappings found. Expected format: CourseCode, CourseName");
      return false;
    }
  };

  // File upload handler (XLSX, CSV, PDF)
  const handleFileUpload = async () => {
    if (!selectedFile || !uploadDept) return;
    setUploading(true);

    try {
      let text = "";
      const lowerName = selectedFile.name.toLowerCase();

      if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
        const XLSX = await import("xlsx");
        const data = await selectedFile.arrayBuffer();
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
        }) as string[][];
        for (const row of json) {
          if (row.length >= 2) {
            const c = String(row[0]).replace(/"/g, '""');
            const n = String(row[1]).replace(/"/g, '""');
            text += `"${c}","${n}"\n`;
          }
        }
      } else if (lowerName.endsWith(".pdf")) {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
        const data = await selectedFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data }).promise;
        const items: string[] = [];

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          for (const item of content.items) {
            if ("str" in item && (item as any).str.trim()) {
              items.push((item as any).str.trim());
            }
          }
        }

        const codeRegex = /^[A-Z]{2,4}\s?-?\s?\d{3,4}$/i;
        for (let i = 0; i < items.length; i++) {
          if (codeRegex.test(items[i])) {
            const code = items[i].replace(/[\s-]/g, "").toUpperCase();
            let name = items[i + 1] || "";
            if (/^[\d.]+$/.test(name) && items[i + 2]) name = items[i + 2];
            if (name && !codeRegex.test(name)) text += `${code},${name}\n`;
          }
        }
        if (!text) {
          toast.warning("Could not auto-detect course codes in PDF.");
        }
      } else {
        text = await selectedFile.text();
      }

      if (text.includes(",")) {
        const ok = await processCsvText(text, uploadDept);
        if (ok) {
          setSelectedFile(null);
          setFileError("");
        }
      } else {
        toast.error("File did not contain valid comma-separated course data.");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to import course data."));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Bulk paste submit
  const handleBulkPaste = async () => {
    if (!pasteText.trim() || !pasteDept) return;
    setPasting(true);
    try {
      const ok = await processCsvText(pasteText, pasteDept);
      if (ok) {
        setPasteText("");
      }
    } finally {
      setPasting(false);
    }
  };

  // Validate file
  const validateAndSetFile = (f: File | null) => {
    setFileError("");
    if (!f) {
      setSelectedFile(null);
      return;
    }
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (!["xlsx", "xls", "csv", "txt", "pdf"].includes(ext)) {
      setFileError("Only CSV, XLSX, XLS, or PDF files are allowed.");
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

  // Modal open
  const openAddModal = () => {
    setEditingCourse(null);
    setFormData({
      code: "",
      name: "",
      department: filterDept || (departments[0]?.id.toLowerCase() || "swe"),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (course: CourseItem) => {
    setEditingCourse(course);
    setFormData({
      code: course.code,
      name: course.name,
      department: course.department.toLowerCase(),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Modal submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = formData.code.trim().toUpperCase();
    const name = formData.name.trim();
    const department = formData.department.toLowerCase();

    const errors: typeof formErrors = {};
    if (!code) errors.code = "Enter the course code.";
    if (!name) errors.name = "Enter the course title.";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      const existingMappings = { ...(allCoursesData?.[department] || {}) };
      // If editing and code changed, remove old key
      if (editingCourse && editingCourse.code !== code && editingCourse.department === department) {
        delete existingMappings[editingCourse.code];
      }

      existingMappings[code] = name;
      await dbWrite.saveCourseMappings(department, existingMappings);
      setModalOpen(false);
      toast.success(editingCourse ? "Course mapping updated" : "Course mapping added");
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not save course mapping."));
    }
  };

  const currentDeptObj = departments.find(
    (d) => d.id.toLowerCase() === filterDept.toLowerCase()
  );

  return (
    <>
      <h1>Course mappings</h1>
      <p className="lead">
        Map course codes to full course titles for automated schedule resolution. Import from Excel, CSV, or PDF.
      </p>

      <div className="diu-fac-lay">
        {/* Left Side Column */}
        <div className="diu-fac-side">
          {/* Card 1: Import */}
          <section className="diu-fac-cd">
            <span className="diu-fac-ic2">
              <BookOpen className="w-5 h-5" />
            </span>
            <h2>Import course data</h2>
            <p className="diu-fac-d">
              Upload an Excel, CSV, or PDF file with course codes and titles.
            </p>

            <div className="diu-fac-fg">
              <label htmlFor="cidp">Target department</label>
              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  id="cidp"
                  value={uploadDept}
                  onChange={(e) => setUploadDept(e.target.value)}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id.toLowerCase()}>
                      {formatDeptName(d)}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </div>

            <div
              className={`diu-fac-dz ${isDragging ? "on" : ""}`}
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
              <small>CSV, XLSX, or PDF up to 10 MB</small>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept=".csv,.txt,.xlsx,.xls,.pdf"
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
              disabled={!selectedFile || !uploadDept || uploading}
              onClick={handleFileUpload}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  Importing…
                </>
              ) : (
                "Import courses"
              )}
            </button>
          </section>

          {/* Card 2: Identity / Code Resolution Preview */}
          <section className="diu-fac-cd">
            <h2>Course code resolution</h2>
            <p className="diu-fac-d">
              When routines display compact codes, DIU Sync automatically translates them into full titles for students.
            </p>
            <div className="diu-fac-map">
              <span className="diu-fac-ci">SWE111</span>
              <ArrowRight />
              <span className="diu-fac-nm">Computer Fundamentals</span>
            </div>
          </section>

          {/* Card 3: Quick Manual Bulk Paste */}
          <section className="diu-fac-cd">
            <h2>Bulk paste entries</h2>
            <p className="diu-fac-d">
              Paste comma-separated lines (Code, Name) directly.
            </p>
            <div className="diu-fac-fg">
              <label htmlFor="pdept">Department</label>
              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  id="pdept"
                  value={pasteDept}
                  onChange={(e) => setPasteDept(e.target.value)}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id.toLowerCase()}>
                      {formatDeptName(d)}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </div>
            <div className="diu-fac-fg">
              <label htmlFor="ptx">Course entries</label>
              <textarea
                className="diu-fac-tx"
                id="ptx"
                rows={4}
                placeholder={"SWE111, Computer Fundamentals\nSWE112, Programming Language 1"}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
            </div>
            <button
              className="diu-fac-bt p w"
              disabled={!pasteText.trim() || !pasteDept || pasting}
              onClick={handleBulkPaste}
            >
              {pasting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                  Importing…
                </>
              ) : (
                "Import pasted data"
              )}
            </button>
          </section>
        </div>

        {/* Right Section: Course Mappings List */}
        <section className="diu-fac-cd" id="lst">
          {/* Toolbar */}
          <div className="diu-fac-tb">
            <label className="diu-fac-sf">
              <Search />
              <input
                id="fq"
                type="search"
                placeholder="Search course code or title..."
                aria-label="Search courses"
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
                <option value="">
                  All departments ({allCoursesList.length})
                </option>
                {departments.map((d) => {
                  const k = d.id.toLowerCase();
                  return (
                    <option key={d.id} value={k}>
                      {formatDeptName(d)} ({deptCounts[k] || 0})
                    </option>
                  );
                })}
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
              Add course
            </button>
            <button
              className="diu-fac-bt"
              id="exp"
              onClick={() => exportCsv(filtered, "courses.csv")}
            >
              <Download />
              Export CSV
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
            <span>Course code &amp; title</span>
            <span>Initial</span>
            <span>Dept</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>

          {/* Rows */}
          <div id="rows">
            {coursesLoading || deptsLoading ? (
              <div className="diu-fac-em">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-2" />
                <p>Loading course mappings...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="diu-fac-em">
                <b>No courses found</b>
                {search || filterDept
                  ? "Try a different search or department filter."
                  : "Upload a file or add courses to get started."}
              </div>
            ) : (
              visibleList.map((item) => {
                const on = selectedIds.has(item.id);
                const dc = getDeptColor(item.department);
                const avatar = item.code.slice(0, 3).toUpperCase();

                return (
                  <div
                    key={item.id}
                    className={`diu-fac-row ${on ? "sel" : ""}`}
                    style={{ "--dc": dc } as React.CSSProperties}
                  >
                    <input
                      type="checkbox"
                      className="diu-fac-cb"
                      checked={on}
                      onChange={() => handleToggleSelect(item.id)}
                      aria-label={`Select ${item.code}`}
                    />

                    <div className="diu-fac-pn">
                      <span className="diu-fac-av">{avatar}</span>
                      <div>
                        <b>
                          {item.code}
                          <span className="diu-fac-des">
                            {item.department.toUpperCase()}
                          </span>
                        </b>
                        <small>{item.name}</small>
                      </div>
                    </div>

                    <span className="diu-fac-ini">{item.code}</span>

                    <span className="diu-fac-dp">
                      <i></i>
                      {item.department.toUpperCase()}
                    </span>

                    <div className="diu-fac-rm">
                      <span className="diu-fac-mob">
                        <span className="diu-fac-ini">{item.code}</span>
                      </span>
                      <span className="diu-fac-mob diu-fac-dp">
                        <i></i>
                        {item.department.toUpperCase()}
                      </span>
                      <div className="diu-fac-ac2">
                        <button
                          type="button"
                          className="diu-fac-rb"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.code}`}
                        >
                          <Pencil />
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`diu-fac-rb rd ${confirmDeleteId === item.id ? "cf" : ""}`}
                          onClick={() => handleDeleteClick(item)}
                          aria-label={`Remove ${item.code}`}
                        >
                          <Trash2 />
                          {confirmDeleteId === item.id ? "Confirm" : ""}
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
                  const selectedRows = allCoursesList.filter((c) =>
                    selectedIds.has(c.id)
                  );
                  exportCsv(selectedRows, "courses-selected.csv");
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

      {/* Modal Dialog for Add / Edit Course */}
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
            <h2 id="mt">
              {editingCourse ? "Edit course mapping" : "Add course mapping"}
            </h2>
            <form id="mf" noValidate onSubmit={handleFormSubmit}>
              <div className="diu-fac-g2">
                <div className="diu-fac-fg full">
                  <label htmlFor="ccode">Course code</label>
                  <input
                    className="diu-fac-in"
                    id="ccode"
                    placeholder="e.g. SWE 111"
                    autoComplete="off"
                    value={formData.code}
                    aria-invalid={!!formErrors.code}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        code: e.target.value.toUpperCase(),
                      });
                      if (formErrors.code)
                        setFormErrors({ ...formErrors, code: undefined });
                    }}
                  />
                  {formErrors.code && (
                    <p className="diu-fac-er" id="e-ccode">
                      {formErrors.code}
                    </p>
                  )}
                </div>

                <div className="diu-fac-fg full">
                  <label htmlFor="cname">Course title</label>
                  <input
                    className="diu-fac-in"
                    id="cname"
                    placeholder="e.g. Introduction to Software Engineering"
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
                    <p className="diu-fac-er" id="e-cname">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                <div className="diu-fac-fg full">
                  <label htmlFor="cdept">Department</label>
                  <div className="diu-fac-sw">
                    <select
                      className="diu-fac-sl"
                      id="cdept"
                      value={formData.department}
                      onChange={(e) =>
                        setFormData({ ...formData, department: e.target.value })
                      }
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id.toLowerCase()}>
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
