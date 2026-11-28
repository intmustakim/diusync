"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Image from "next/image";
import {
  FileText,
  FileCheck2,
  Download,
  Printer,
  Sparkles,
  Users,
  User,
  GraduationCap,
  Calendar,
  Layers,
  RotateCcw,
  RotateCw,
  UploadCloud,
  Check,
  ChevronDown,
  FileCode,
  FileImage,
  Plus,
  Trash2,
  Eye,
  Edit3,
  Loader2,
  Search,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { useTeachers, useDepartments, useCourseMappings } from "@/lib/db";
import coverPresets from "@/data/coverpage-presets.json";
import courseCatalog from "@/lib/course-catalog.json";
import {
  OFFICIAL_TEMPLATES,
  OTHER_REPORT_TYPES,
  type OfficialCoverPageTemplate,
  type RubricCriterion,
} from "@/lib/coverpage-templates";
import {
  exportToPdf,
  exportToWord,
  exportToImage,
  generateCoverPdfBytes,
  triggerPrint,
  type CoverPageData,
  type GroupMember,
} from "@/lib/coverpage-export";
import {
  mergeCoverWithPdf,
  getPdfPageCount,
  downloadPdfBytes,
} from "@/lib/pdf-merger";
import { AttachedPdfViewer } from "./components/AttachedPdfViewer";
import "./coverpage.css";

const REPORT_TYPES = [
  "Theory Assignment Report",
  "Lab Report",
  "Lab Assignment Report",
  "Project Report",
  "Case Study Report",
  "Term Paper",
  "Assignment 01",
  "Assignment 02",
  "Midterm Assignment Report",
  "Final Assignment Report",
];

const DESIGNATION_PRESETS = [
  "Lecturer",
  "Senior Lecturer",
  "Assistant Professor",
  "Associate Professor",
  "Professor",
];

function getCurrentSemester(): string {
  const now = new Date();
  const m = now.getMonth();
  const y = now.getFullYear();
  if (m <= 3) return `Spring ${y}`;
  if (m <= 7) return `Summer ${y}`;
  return `Fall ${y}`;
}

function getTodayFormattedDate(): string {
  const d = new Date();
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return `${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
}

interface AttachedPdfState {
  id: string;
  file: File;
  name: string;
  sizeStr: string;
  pageCount: number;
  bytes: Uint8Array;
}

export default function CoverPageStudio() {
  const paperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Database hooks
  const { teachers: firebaseTeachers, loading: teachersLoading } = useTeachers();
  const { departments } = useDepartments();

  // Form State - Report & Semester
  const [reportTitle, setReportTitle] = useState("Theory Assignment Report");
  const [semester, setSemester] = useState(getCurrentSemester());
  const [customSemester, setCustomSemester] = useState("");

  // Attached PDFs for Live Merging & Preview
  const [attachedPdfs, setAttachedPdfs] = useState<AttachedPdfState[]>([]);
  const [activePreviewPdfId, setActivePreviewPdfId] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<"cover" | "attached" | "merged">("cover");

  const totalAttachedPages = useMemo(() => {
    return attachedPdfs.reduce((sum, p) => sum + p.pageCount, 0);
  }, [attachedPdfs]);

  const activeAttachedPdf = useMemo(() => {
    return attachedPdfs.find((p) => p.id === activePreviewPdfId) || attachedPdfs[0] || null;
  }, [attachedPdfs, activePreviewPdfId]);

  // Department State
  const [selectedDeptKey, setSelectedDeptKey] = useState("swe");
  const { mappings: fbCourseMappings } = useCourseMappings(selectedDeptKey);

  // Courses state from Question Bank API
  const [qbCourses, setQbCourses] = useState<{ id: number; name: string; departmentShortName?: string }[]>([]);
  const [loadingQbCourses, setLoadingQbCourses] = useState(false);

  // Course & Teacher Inputs
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseSearchQuery, setCourseSearchQuery] = useState("");
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);

  const [teacherName, setTeacherName] = useState("");
  const [teacherDesignation, setTeacherDesignation] = useState("");
  const [teacherSearchQuery, setTeacherSearchQuery] = useState("");
  const [teacherDropdownOpen, setTeacherDropdownOpen] = useState(false);

  // Student Details
  const [isGroupAssignment, setIsGroupAssignment] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([
    { name: "", id: "", batch: "", section: "" },
    { name: "", id: "", batch: "", section: "" },
  ]);

  // Submission Date & Rubric
  const [submissionDate, setSubmissionDate] = useState(getTodayFormattedDate());
  const [includeRubric, setIncludeRubric] = useState(true);

  // Selected Official Template from "DIU All Required Cover pages.docx"
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("theory-assignment");
  const [rubricHeader, setRubricHeader] = useState<string>(OFFICIAL_TEMPLATES[0].rubricHeader);
  const [rubricCriteria, setRubricCriteria] = useState<RubricCriterion[]>(
    OFFICIAL_TEMPLATES[0].criteria.map((c) => ({ ...c }))
  );

  const rubricTotal = useMemo(() => {
    return rubricCriteria.reduce((sum, c) => sum + (Number(c.maxMark) || 0), 0);
  }, [rubricCriteria]);

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tmpl = OFFICIAL_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      setReportTitle(tmpl.title);
      setRubricHeader(tmpl.rubricHeader);
      setRubricCriteria(tmpl.criteria.map((c) => ({ ...c })));
      setIncludeRubric(true);
      toast.success(`Loaded ${tmpl.shortTitle} (${tmpl.badge})`);
      return;
    }
    if (templateId === "custom") {
      setReportTitle("Project Report");
      return;
    }
    const foundOther = OTHER_REPORT_TYPES.find((t) => t === templateId);
    if (foundOther) {
      setReportTitle(foundOther);
      toast.success(`Loaded ${foundOther}`);
    }
  };

  const handleFilesSelected = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const pdfFiles = fileArray.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );

    if (pdfFiles.length === 0) {
      toast.error("Please upload valid PDF files");
      return;
    }

    const toastId = toast.loading(
      `Processing ${pdfFiles.length} PDF file${pdfFiles.length > 1 ? "s" : ""}...`
    );

    try {
      const newItems: AttachedPdfState[] = [];
      for (const file of pdfFiles) {
        const arrayBuffer = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const pageCount = await getPdfPageCount(bytes);
        const sizeStr =
          file.size / 1024 < 1000
            ? `${(file.size / 1024).toFixed(1)} KB`
            : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

        newItems.push({
          id: `pdf-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          file,
          name: file.name,
          sizeStr,
          pageCount,
          bytes,
        });
      }

      setAttachedPdfs((prev) => [...prev, ...newItems]);
      if (newItems.length > 0) {
        setActivePreviewPdfId(newItems[0].id);
        setPreviewMode("attached");
      }

      const addedPages = newItems.reduce((acc, it) => acc + it.pageCount, 0);
      toast.success(
        `Attached ${newItems.length} PDF${newItems.length > 1 ? "s" : ""} (${addedPages} pages). Ready to preview & merge!`,
        { id: toastId }
      );
    } catch (err) {
      console.error("Error reading PDF files:", err);
      toast.error(
        "Could not parse PDF files. Make sure they are not corrupted or password protected.",
        { id: toastId }
      );
    }
  };

  const handleRemovePdf = (id: string) => {
    setAttachedPdfs((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) {
        setPreviewMode("cover");
        setActivePreviewPdfId("");
      } else if (activePreviewPdfId === id) {
        setActivePreviewPdfId(next[0].id);
      }
      return next;
    });
    toast("Attached PDF removed");
  };

  const handleUpdateCriterion = (idx: number, field: "label" | "maxMark", val: string | number) => {
    setRubricCriteria((prev) => {
      const copy = [...prev];
      if (field === "maxMark") {
        copy[idx] = { ...copy[idx], maxMark: Math.max(0, Number(val) || 0) };
      } else {
        copy[idx] = { ...copy[idx], label: String(val) };
      }
      return copy;
    });
  };

  const handleAddCriterion = () => {
    setRubricCriteria((prev) => [
      ...prev,
      { id: `crit-${Date.now()}`, label: "New Criterion", maxMark: 5 },
    ]);
  };

  const handleRemoveCriterion = (idx: number) => {
    if (rubricCriteria.length <= 1) {
      toast.error("At least one criterion is required");
      return;
    }
    setRubricCriteria((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleResetRubricToTemplate = () => {
    const tmpl = OFFICIAL_TEMPLATES.find((t) => t.id === selectedTemplateId) || OFFICIAL_TEMPLATES[0];
    setRubricHeader(tmpl.rubricHeader);
    setRubricCriteria(tmpl.criteria.map((c) => ({ ...c })));
    toast.success(`Reset rubric to official ${tmpl.shortTitle} standards`);
  };

  // UI State
  const [mobilePanel, setMobilePanel] = useState<"edit" | "preview">("edit");
  const [busyExport, setBusyExport] = useState<string | null>(null);
  const [scale, setScale] = useState(0.55);

  // Fetch courses from Question Bank API
  useEffect(() => {
    let isCancelled = false;
    async function loadCourses() {
      setLoadingQbCourses(true);
      try {
        const res = await fetch("/api/questionbank/courses");
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && Array.isArray(data)) {
            setQbCourses(data);
          }
        }
      } catch (err) {
        console.warn("Could not fetch Question Bank courses:", err);
      } finally {
        if (!isCancelled) setLoadingQbCourses(false);
      }
    }
    loadCourses();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Compute responsive zoom scale for mobile/tablet preview (matching diu-sync-cover-page.html)
  useEffect(() => {
    function updateScale() {
      if (!containerRef.current) return;
      const el = containerRef.current;
      const pw = el.parentElement;
      const w = el.clientWidth > 0 ? el.clientWidth : (pw && pw.clientWidth > 28 ? pw.clientWidth - 28 : 0);
      if (w > 0) {
        const sc = Math.min(1, Math.max(0.3, w / 794));
        setScale(sc);
      }
    }
    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => updateScale());
      if (containerRef.current) ro.observe(containerRef.current);
      if (containerRef.current?.parentElement) ro.observe(containerRef.current.parentElement);
    }
    window.addEventListener("resize", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (mobilePanel === "preview") {
      const update = () => {
        if (!containerRef.current) return;
        const el = containerRef.current;
        const pw = el.parentElement;
        const w = el.clientWidth > 0 ? el.clientWidth : (pw && pw.clientWidth > 28 ? pw.clientWidth - 28 : 0);
        if (w > 0) {
          setScale(Math.min(1, Math.max(0.3, w / 794)));
        }
      };
      update();
      const tm = setTimeout(update, 30);
      const tm2 = setTimeout(update, 120);
      return () => {
        clearTimeout(tm);
        clearTimeout(tm2);
      };
    }
  }, [mobilePanel]);

  // Combined Teacher Directory (Firebase RTDB + Presets fallback)
  const combinedTeachers = useMemo(() => {
    const list: { name: string; designation: string; department?: string; initial?: string }[] = [];
    const seenNames = new Set<string>();

    // 1. Prioritize real-time teachers from DIUSync Firebase
    if (firebaseTeachers && Array.isArray(firebaseTeachers)) {
      firebaseTeachers.forEach((t: any) => {
        if (t && t.name && !seenNames.has(t.name.toLowerCase().trim())) {
          seenNames.add(t.name.toLowerCase().trim());
          list.push({
            name: t.name.trim(),
            designation: t.designation || "Faculty",
            department: t.department,
            initial: t.initial,
          });
        }
      });
    }

    // 2. Add preset database teachers
    const presetDeptObj = (coverPresets as any)?.faculty?.[selectedDeptKey];
    let presetDeptTeachers: any[] = [];
    if (Array.isArray(presetDeptObj)) {
      presetDeptTeachers = presetDeptObj;
    } else if (presetDeptObj && Array.isArray(presetDeptObj.faculty)) {
      presetDeptTeachers = presetDeptObj.faculty;
    } else if (presetDeptObj && typeof presetDeptObj === "object") {
      const listVal = Object.values(presetDeptObj).find((v) => Array.isArray(v));
      if (Array.isArray(listVal)) presetDeptTeachers = listVal as any[];
    }

    if (Array.isArray(presetDeptTeachers)) {
      presetDeptTeachers.forEach((t: any) => {
        if (t && t.name && !seenNames.has(t.name.toLowerCase().trim())) {
          seenNames.add(t.name.toLowerCase().trim());
          list.push({
            name: t.name.trim(),
            designation: t.designation || "Lecturer",
            department: selectedDeptKey,
          });
        }
      });
    }

    return list;
  }, [firebaseTeachers, selectedDeptKey]);

  // Filtered teachers for combobox
  const filteredTeachers = useMemo(() => {
    if (!teacherSearchQuery.trim()) return combinedTeachers.slice(0, 40);
    const q = teacherSearchQuery.toLowerCase().trim();
    return combinedTeachers
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.designation.toLowerCase().includes(q) ||
          (t.initial && t.initial.toLowerCase().includes(q))
      )
      .slice(0, 40);
  }, [combinedTeachers, teacherSearchQuery]);

  // Combined Courses List (Question Bank API + Firebase RTDB course mappings)
  const availableCourses = useMemo(() => {
    const list: { code: string; name: string }[] = [];
    const seenCodes = new Set<string>();

    // 1. Firebase RTDB course mappings for current department
    if (fbCourseMappings) {
      Object.entries(fbCourseMappings).forEach(([cCode, cName]) => {
        const cleanCode = cCode.trim();
        if (cleanCode && !seenCodes.has(cleanCode.toUpperCase())) {
          seenCodes.add(cleanCode.toUpperCase());
          list.push({
            code: cleanCode,
            name: String(cName).trim(),
          });
        }
      });
    }

    // 2. Question Bank API courses
    if (qbCourses && qbCourses.length > 0) {
      const currentDeptUpper = selectedDeptKey.toUpperCase();
      qbCourses.forEach((c) => {
        if (
          !c.departmentShortName ||
          c.departmentShortName.toUpperCase() === currentDeptUpper ||
          c.departmentShortName.toUpperCase() === "GENERAL"
        ) {
          // Check if course has code prefix or standard name
          const codeMatch = c.name.match(/^([A-Z]{2,4}\s*\d{3}[A-Z]?)\s*[-:]?\s*(.*)$/i);
          let parsedCode = "";
          let parsedName = c.name;
          if (codeMatch) {
            parsedCode = codeMatch[1].trim();
            parsedName = codeMatch[2].trim() || c.name;
          }

          if (parsedCode && !seenCodes.has(parsedCode.toUpperCase())) {
            seenCodes.add(parsedCode.toUpperCase());
            list.push({
              code: parsedCode,
              name: parsedName,
            });
          } else if (!codeMatch && !seenCodes.has(c.name.toUpperCase())) {
            list.push({
              code: "",
              name: c.name,
            });
          }
        }
      });
    }

    // 3. Question Bank & Scanned Papers 1,120+ courses catalog
    const catalog = courseCatalog as Record<string, string>;
    Object.entries(catalog).forEach(([code, title]) => {
      if (code && !code.includes(" ") && !seenCodes.has(code.toUpperCase())) {
        seenCodes.add(code.toUpperCase());
        list.push({
          code,
          name: title,
        });
      }
    });

    return list;
  }, [fbCourseMappings, qbCourses, selectedDeptKey]);

  // Filtered courses for combobox
  const filteredCourses = useMemo(() => {
    if (!courseSearchQuery.trim()) return availableCourses.slice(0, 40);
    const q = courseSearchQuery.toLowerCase().trim();
    return availableCourses
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.code && c.code.toLowerCase().includes(q))
      )
      .slice(0, 40);
  }, [availableCourses, courseSearchQuery]);

  // Department name resolver
  const activeDeptObj = useMemo(() => {
    return departments.find(
      (d) => d.id.toLowerCase() === selectedDeptKey.toLowerCase()
    );
  }, [departments, selectedDeptKey]);

  const activeDeptFullName = activeDeptObj
    ? activeDeptObj.name
    : (coverPresets as any).departments?.[selectedDeptKey]?.name || "Daffodil International University";

  // Data payload for exports
  const coverData: CoverPageData = useMemo(() => {
    return {
      reportTitle,
      semester: semester === "__custom__" ? customSemester : semester,
      studentName,
      studentId,
      batch,
      section,
      isGroupAssignment,
      groupMembers: groupMembers.filter((m) => m.name.trim() || m.id.trim()),
      deptName: activeDeptFullName,
      courseCode,
      courseName,
      teacherName,
      teacherDesignation,
      submissionDate,
      includeRubric,
      rubricHeader,
      rubricCriteria: rubricCriteria.map((c) => ({
        label: c.label,
        maxMark: Number(c.maxMark) || 0,
      })),
      rubricTotal,
    };
  }, [
    reportTitle,
    semester,
    customSemester,
    studentName,
    studentId,
    batch,
    section,
    isGroupAssignment,
    groupMembers,
    activeDeptFullName,
    courseCode,
    courseName,
    teacherName,
    teacherDesignation,
    submissionDate,
    includeRubric,
    rubricHeader,
    rubricCriteria,
    rubricTotal,
  ]);

  // Export handlers
  const handleExportWord = async () => {
    setBusyExport("word");
    try {
      await exportToWord(coverData);
      toast.success("Microsoft Word (.docx) document downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export Word document");
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportPdf = async () => {
    if (!paperRef.current) return;
    setBusyExport("pdf");
    try {
      const cleanName = (courseCode || reportTitle).replace(/[^a-zA-Z0-9_-]/g, "_");
      await exportToPdf(paperRef.current, `${cleanName}_Coverpage.pdf`);
      toast.success("PDF document downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export PDF");
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportMergedPdf = async () => {
    if (!paperRef.current || attachedPdfs.length === 0) return;
    setBusyExport("merged");
    try {
      toast.loading("Generating cover page and merging attached PDFs...", { id: "merge-pdf" });
      const coverPdfBytes = await generateCoverPdfBytes(paperRef.current);
      const mergedBytes = await mergeCoverWithPdf({
        coverPdfBytes,
        attachedPdfBytesList: attachedPdfs.map((p) => p.bytes),
        watermarkText: "Edited By DIUSync.com/coverpage",
      });
      const cleanName = (courseCode || reportTitle).replace(/[^a-zA-Z0-9_-]/g, "_");
      downloadPdfBytes(mergedBytes, `${cleanName}_Merged_Assignment.pdf`);
      toast.success(
        `Merged ${attachedPdfs.length} PDF${attachedPdfs.length > 1 ? "s" : ""} (${totalAttachedPages + 1} pages total)! Added watermark: Edited By DIUSync.com/coverpage`,
        { id: "merge-pdf" }
      );
    } catch (err) {
      console.error("Error merging PDF:", err);
      toast.error("Failed to merge PDF. Please check the files and try again.", { id: "merge-pdf" });
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportJpg = async () => {
    if (!paperRef.current) return;
    setBusyExport("jpg");
    try {
      const cleanName = (courseCode || reportTitle).replace(/[^a-zA-Z0-9_-]/g, "_");
      await exportToImage(paperRef.current, `${cleanName}_Coverpage.jpg`);
      toast.success("High-res JPG image downloaded!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export image");
    } finally {
      setBusyExport(null);
    }
  };

  const handlePrint = () => {
    triggerPrint();
  };

  const handleClearAll = () => {
    if (confirm("Reset cover page form to default?")) {
      handleSelectTemplate("theory-assignment");
      setCourseCode("");
      setCourseName("");
      setTeacherName("");
      setTeacherDesignation("");
      setStudentName("");
      setStudentId("");
      setBatch("");
      setSection("");
      setIsGroupAssignment(false);
      setSubmissionDate(getTodayFormattedDate());
      setIncludeRubric(true);
      setAttachedPdfs([]);
      setActivePreviewPdfId("");
      setPreviewMode("cover");
      toast("Form reset to default");
    }
  };

  return (
    <div className="w-full bg-[var(--bg)] text-[var(--fg)]">
      <div className="cp-wrap">
        {/* Top Eyebrow & Hero Header */}
        <div className="cp-h">
          <div>
            <span className="cp-ey">
              <FileText className="i" />
              Official academic utility
            </span>
            <h1>
              Cover page <mark>studio</mark>
            </h1>
            <p className="cp-ld">
              Generate official DIU assignment and lab report cover pages with real faculty and course data. Download as Word, print, or save as PDF.
            </p>
          </div>
          <div className="cp-ha">
            <button
              type="button"
              className="cp-b"
              id="clr"
              onClick={handleClearAll}
              title="Reset all fields"
            >
              <RotateCcw className="i" />
              Clear
            </button>
            {attachedPdfs.length > 0 && (
              <button
                type="button"
                className="cp-b p"
                onClick={handleExportMergedPdf}
                disabled={busyExport !== null}
                title={`Download Merged PDF (${totalAttachedPages + 1} Pages)`}
              >
                {busyExport === "merged" ? (
                  <Loader2 className="i animate-spin" />
                ) : (
                  <Layers className="i" />
                )}
                Merged PDF ({totalAttachedPages + 1}p)
              </button>
            )}
            <button
              type="button"
              className={`cp-b ${attachedPdfs.length > 0 ? "" : "p"}`}
              id="wd0"
              onClick={handleExportWord}
              disabled={busyExport !== null}
            >
              {busyExport === "word" ? (
                <Loader2 className="i animate-spin" />
              ) : (
                <FileCode className="i" />
              )}
              Word
            </button>
          </div>
        </div>

        {/* Mobile Panel Switcher */}
        <div className="cp-mt" id="mt" role="group" aria-label="Panel">
          <button
            type="button"
            data-p="f"
            aria-pressed={mobilePanel === "edit"}
            onClick={() => setMobilePanel("edit")}
          >
            <FileText className="i" />
            Details
          </button>
          <button
            type="button"
            data-p="v"
            aria-pressed={mobilePanel === "preview"}
            onClick={() => setMobilePanel("preview")}
          >
            <Eye className="i" />
            Preview
          </button>
        </div>

        {/* Main 2-Column Grid */}
        <div className="cp-lay">
          {/* Left Column: Form Controls */}
          <div className={`cp-fm ${mobilePanel === "preview" ? "mob-hidden" : ""}`} id="fm">
            {/* Card 1: Official Required Templates */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <FileCheck2 className="i" />
                </span>
                <h2>DIU required cover pages</h2>
                <span className="cp-bd">Official standard</span>
              </div>
              <p className="cp-hn">
                Select an official DIU template from the required student handbook.
              </p>

              <div className="cp-f">
                <label htmlFor="tp">
                  Cover page template / report type <b>*</b>
                </label>
                <div className="cp-sw">
                  <select
                    className="cp-sl"
                    id="tp"
                    value={selectedTemplateId}
                    onChange={(e) => handleSelectTemplate(e.target.value)}
                  >
                    <optgroup label="Official DIU Required Templates (Handbook)">
                      {OFFICIAL_TEMPLATES.map((tmpl) => (
                        <option key={tmpl.id} value={tmpl.id}>
                          {tmpl.title} ({tmpl.badge})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other Academic Reports">
                      {OTHER_REPORT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                      <option value="custom">Custom Report / Other Criteria...</option>
                    </optgroup>
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              <div className="cp-f">
                <label htmlFor="ti">Report title display</label>
                <input
                  className="cp-in"
                  id="ti"
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Lab Performance Report"
                />
              </div>

              <div className="cp-f">
                <label htmlFor="sm">
                  Semester <b>*</b>
                </label>
                <div className="cp-sw">
                  <select
                    className="cp-sl"
                    id="sm"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                  >
                    <option value="Spring 2026">Spring 2026</option>
                    <option value="Summer 2026">Summer 2026</option>
                    <option value="Fall 2026">Fall 2026</option>
                    <option value="Spring 2027">Spring 2027</option>
                    <option value="Summer 2027">Summer 2027</option>
                    <option value="Fall 2027">Fall 2027</option>
                    <option value="__custom__">Other / Custom Semester...</option>
                  </select>
                  <ChevronDown className="i" />
                </div>
                {semester === "__custom__" && (
                  <input
                    type="text"
                    className="cp-in mt-2"
                    placeholder="Type custom semester (e.g. Summer 2026)"
                    value={customSemester}
                    onChange={(e) => setCustomSemester(e.target.value)}
                  />
                )}
              </div>
            </div>

            {/* Card 2: Attach Assignment PDF (Live PDF Merger) */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <Layers className="i" />
                </span>
                <h2>Attach assignment PDF</h2>
                <span className="cp-bd r">Live PDF merger</span>
              </div>
              <p className="cp-hn">
                Attach your completed assignment, lab report, or multiple PDF files to merge them behind this cover page.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                id="fi"
                multiple
                accept="application/pdf,.pdf"
                hidden
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }
                }}
              />

              {attachedPdfs.length === 0 ? (
                <div
                  className="cp-dz"
                  id="dz"
                  tabIndex={0}
                  role="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      handleFilesSelected(e.dataTransfer.files);
                    }
                  }}
                >
                  <span className="ic">
                    <UploadCloud className="i" />
                  </span>
                  <b>Click or drag PDF(s) here</b>
                  <small>Supports multiple PDF files (assignment, report, appendices)</small>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {attachedPdfs.map((pdf, idx) => {
                    const isActive = activePreviewPdfId === pdf.id || (!activePreviewPdfId && idx === 0);
                    return (
                      <div
                        key={pdf.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                          isActive && previewMode === "attached"
                            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 shadow-xs"
                            : "bg-[var(--card)] border-[var(--bd)] text-[var(--fg)] hover:border-[var(--mut)]"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-red-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate text-[var(--fg)]" title={pdf.name}>
                            {pdf.name}
                          </div>
                          <div className="text-[11px] text-[var(--mut)]">
                            {pdf.sizeStr} · {pdf.pageCount} {pdf.pageCount === 1 ? "page" : "pages"}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`h-8 px-2.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border ${
                            isActive && previewMode === "attached"
                              ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                              : "bg-[var(--sub)] hover:bg-[var(--card)] border-[var(--bd)] text-[var(--fg)]"
                          }`}
                          onClick={() => {
                            setActivePreviewPdfId(pdf.id);
                            setPreviewMode("attached");
                            if (mobilePanel === "edit") setMobilePanel("preview");
                          }}
                          title={`Preview ${pdf.name}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Preview
                        </button>

                        <button
                          type="button"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mut)] hover:text-red-500 hover:bg-red-500/10 transition-all cursor-pointer"
                          aria-label={`Remove ${pdf.name}`}
                          onClick={() => handleRemovePdf(pdf.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    className="w-full py-2.5 px-3 border border-dashed border-[var(--bd)] hover:border-emerald-500/60 rounded-xl text-xs font-semibold text-[var(--mut)] hover:text-[var(--fg)] bg-[var(--card)]/50 hover:bg-[var(--card)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Plus className="w-4 h-4 text-emerald-500" />
                    <span>Attach another PDF...</span>
                  </button>
                </div>
              )}
            </div>

            {/* Card 3: Department & Course */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <GraduationCap className="i" />
                </span>
                <h2>Department &amp; course</h2>
              </div>

              <div className="cp-f">
                <label htmlFor="dp">DIU department</label>
                <div className="cp-sw">
                  <select
                    className="cp-sl"
                    id="dp"
                    value={selectedDeptKey}
                    onChange={(e) => {
                      setSelectedDeptKey(e.target.value);
                      setCourseSearchQuery("");
                      setTeacherSearchQuery("");
                    }}
                  >
                    {Object.entries((coverPresets as any).departments || {}).map(
                      ([key, dept]: [string, any]) => (
                        <option key={key} value={key}>
                          {dept.name} — {dept.shortName || key.toUpperCase()}
                        </option>
                      )
                    )}
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              <div className="cp-f cp-ac">
                <label htmlFor="cq">Select course (question bank &amp; routine)</label>
                <input
                  className="cp-in"
                  id="cq"
                  placeholder="Search course code or name"
                  autoComplete="off"
                  value={courseSearchQuery}
                  onFocus={() => setCourseDropdownOpen(true)}
                  onChange={(e) => {
                    setCourseSearchQuery(e.target.value);
                    setCourseDropdownOpen(true);
                  }}
                />
                {courseDropdownOpen && filteredCourses.length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setCourseDropdownOpen(false)}
                    />
                    <div className="cp-dd" id="cd">
                      {filteredCourses.slice(0, 10).map((c, i) => (
                        <button
                          key={`${c.code}-${c.name}-${i}`}
                          type="button"
                          onClick={() => {
                            if (c.code) setCourseCode(c.code);
                            setCourseName(c.name);
                            setCourseSearchQuery(
                              c.code ? `${c.code} - ${c.name}` : c.name
                            );
                            setCourseDropdownOpen(false);
                          }}
                        >
                          {c.code || c.name}
                          <small>
                            {c.name} · {selectedDeptKey.toUpperCase()}
                          </small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="cp-g2">
                <div className="cp-f">
                  <label htmlFor="cc">
                    Course code <b>*</b>
                  </label>
                  <input
                    className="cp-in"
                    id="cc"
                    placeholder="e.g. CSE 221"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                  />
                </div>
                <div className="cp-f">
                  <label htmlFor="cn">
                    Course name <b>*</b>
                  </label>
                  <input
                    className="cp-in"
                    id="cn"
                    placeholder="e.g. Algorithms"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Card 4: Student Details */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <User className="i" />
                </span>
                <h2>Student details</h2>
                <div className="cp-sg" id="md">
                  <button
                    type="button"
                    data-m="s"
                    aria-pressed={!isGroupAssignment}
                    onClick={() => setIsGroupAssignment(false)}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    data-m="g"
                    aria-pressed={isGroupAssignment}
                    onClick={() => setIsGroupAssignment(true)}
                  >
                    Group
                  </button>
                </div>
              </div>

              {!isGroupAssignment ? (
                <div id="st1">
                  <div className="cp-f">
                    <label htmlFor="sn">
                      Student name <b>*</b>
                    </label>
                    <input
                      className="cp-in"
                      id="sn"
                      placeholder="Enter student's full name"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                    />
                  </div>
                  <div className="cp-f">
                    <label htmlFor="si">
                      Student ID <b>*</b>
                    </label>
                    <input
                      className="cp-in"
                      id="si"
                      placeholder="e.g. 221-15-5432"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div id="st2">
                  <div className="cp-f" style={{ marginTop: 12 }}>
                    <label>Group members</label>
                    <div id="gl">
                      {groupMembers.map((m, idx) => (
                        <div key={idx} className="cp-gr">
                          <input
                            className="cp-in"
                            placeholder="Name"
                            value={m.name}
                            onChange={(e) => {
                              const updated = [...groupMembers];
                              updated[idx].name = e.target.value;
                              setGroupMembers(updated);
                            }}
                          />
                          <input
                            className="cp-in"
                            placeholder="ID"
                            value={m.id}
                            onChange={(e) => {
                              const updated = [...groupMembers];
                              updated[idx].id = e.target.value;
                              setGroupMembers(updated);
                            }}
                          />
                          <button
                            type="button"
                            className="cp-ib"
                            aria-label="Remove member"
                            onClick={() => {
                              if (groupMembers.length > 1) {
                                setGroupMembers(
                                  groupMembers.filter((_, i) => i !== idx)
                                );
                              }
                            }}
                          >
                            <Trash2 className="i" />
                          </button>
                        </div>
                      ))}
                    </div>
                    {groupMembers.length < 6 && (
                      <button
                        type="button"
                        className="cp-ad"
                        id="ga"
                        onClick={() =>
                          setGroupMembers([
                            ...groupMembers,
                            { name: "", id: "", batch: "", section: "" },
                          ])
                        }
                      >
                        <Plus className="i" />
                        Add member
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="cp-g2">
                <div className="cp-f">
                  <label htmlFor="bt">
                    Batch <b>*</b>
                  </label>
                  <input
                    className="cp-in"
                    id="bt"
                    placeholder="e.g. 60th or 48"
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                  />
                </div>
                <div className="cp-f">
                  <label htmlFor="sc">
                    Section <b>*</b>
                  </label>
                  <input
                    className="cp-in"
                    id="sc"
                    placeholder="e.g. D or K"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Card 5: Faculty & Submission */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <Users className="i" />
                </span>
                <h2>Faculty &amp; submission</h2>
              </div>

              <div className="cp-f cp-ac">
                <label htmlFor="tq">Select faculty / teacher (directory)</label>
                <input
                  className="cp-in"
                  id="tq"
                  placeholder="Search teacher by name or initial"
                  autoComplete="off"
                  value={teacherSearchQuery}
                  onFocus={() => setTeacherDropdownOpen(true)}
                  onChange={(e) => {
                    setTeacherSearchQuery(e.target.value);
                    setTeacherDropdownOpen(true);
                  }}
                />
                {teacherDropdownOpen && filteredTeachers.length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setTeacherDropdownOpen(false)}
                    />
                    <div className="cp-dd" id="td">
                      {filteredTeachers.slice(0, 10).map((t, i) => (
                        <button
                          key={`${t.name}-${i}`}
                          type="button"
                          onClick={() => {
                            setTeacherName(t.name);
                            setTeacherDesignation(t.designation);
                            setTeacherSearchQuery(
                              t.initial ? `${t.name} (${t.initial})` : t.name
                            );
                            setTeacherDropdownOpen(false);
                          }}
                        >
                          {t.name}
                          <small>
                            {t.designation}
                            {t.initial ? ` (${t.initial})` : ""}
                          </small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="cp-f">
                <label htmlFor="tn">
                  Course teacher name <b>*</b>
                </label>
                <input
                  className="cp-in"
                  id="tn"
                  placeholder="Enter teacher's name"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                />
              </div>

              <div className="cp-g2">
                <div className="cp-f">
                  <label htmlFor="dr">Designation preset</label>
                  <div className="cp-sw">
                    <select
                      className="cp-sl"
                      id="dr"
                      value={
                        DESIGNATION_PRESETS.includes(teacherDesignation)
                          ? teacherDesignation
                          : ""
                      }
                      onChange={(e) => setTeacherDesignation(e.target.value)}
                    >
                      <option value="">— Choose designation —</option>
                      {DESIGNATION_PRESETS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="i" />
                  </div>
                </div>

                <div className="cp-f">
                  <label htmlFor="dg">
                    Designation <b>*</b>
                  </label>
                  <input
                    className="cp-in"
                    id="dg"
                    placeholder="e.g. Assistant Professor"
                    value={teacherDesignation}
                    onChange={(e) => setTeacherDesignation(e.target.value)}
                  />
                </div>
              </div>

              <div className="cp-f">
                <label htmlFor="sd">
                  Submission date <b>*</b>
                </label>
                <input
                  className="cp-in"
                  id="sd"
                  value={submissionDate}
                  onChange={(e) => setSubmissionDate(e.target.value)}
                />
                <div className="cp-qk" id="qk">
                  <button
                    type="button"
                    data-q="t"
                    aria-pressed={submissionDate === getTodayFormattedDate()}
                    onClick={() => setSubmissionDate(getTodayFormattedDate())}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    data-q="b"
                    aria-pressed={
                      submissionDate.includes("...") || submissionDate.includes("…")
                    }
                    onClick={() => setSubmissionDate("……. /……/…….")}
                  >
                    Blank dotted
                  </button>
                </div>
              </div>
            </div>

            {/* Card 6: Evaluation Rubric Table */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <Layers className="i" />
                </span>
                <h2>Evaluation rubric table</h2>
                <label className="cp-tg">
                  <input
                    type="checkbox"
                    id="ri"
                    checked={includeRubric}
                    onChange={(e) => setIncludeRubric(e.target.checked)}
                  />
                  <i></i>
                  Include
                </label>
              </div>

              {includeRubric && (
                <div id="rb">
                  <div className="cp-rt">
                    <span>
                      Total rubric mark:
                      <span className="mk" id="rm">
                        {rubricTotal} marks
                      </span>
                    </span>
                    <button
                      type="button"
                      id="rr"
                      onClick={handleResetRubricToTemplate}
                    >
                      <RotateCcw className="i" />
                      Reset to official
                    </button>
                  </div>

                  <div className="cp-f">
                    <label htmlFor="rh">Table header banner</label>
                    <input
                      className="cp-in"
                      id="rh"
                      value={rubricHeader}
                      onChange={(e) => setRubricHeader(e.target.value)}
                      placeholder="Only for the course Teacher"
                    />
                  </div>

                  <div className="cp-f" style={{ marginBottom: 0 }}>
                    <label>Criteria &amp; allocated marks</label>
                    <div id="rl">
                      {rubricCriteria.map((crit, idx) => (
                        <div key={crit.id || idx} className="cp-rr">
                          <input
                            className="cp-in"
                            value={crit.label}
                            aria-label="Criterion"
                            onChange={(e) =>
                              handleUpdateCriterion(idx, "label", e.target.value)
                            }
                          />
                          <input
                            className="cp-in mk"
                            value={crit.maxMark}
                            inputMode="numeric"
                            aria-label="Marks"
                            onChange={(e) =>
                              handleUpdateCriterion(
                                idx,
                                "maxMark",
                                parseInt(e.target.value.replace(/[^0-9.]/g, ""), 10) || 0
                              )
                            }
                          />
                          <button
                            type="button"
                            className="cp-ib"
                            aria-label="Remove row"
                            onClick={() => handleRemoveCriterion(idx)}
                          >
                            <Trash2 className="i" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="cp-ad"
                      id="ra"
                      onClick={handleAddCriterion}
                    >
                      <Plus className="i" />
                      Add criterion row
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live A4 Paper Sheet Preview & Actions */}
          <div className={`cp-pv ${mobilePanel === "edit" ? "mob-hidden" : ""}`} id="pv">
            {/* Action Toolbar */}
            <div className="cp-pb">
              <span>
                <Eye className="i" style={{ width: 16, height: 16 }} />
                Live preview (A4)
              </span>

              {attachedPdfs.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportMergedPdf}
                  disabled={busyExport !== null}
                  className="cp-b p"
                  title={`Download Merged PDF (${totalAttachedPages + 1} Pages)`}
                >
                  {busyExport === "merged" ? (
                    <Loader2 className="i animate-spin" />
                  ) : (
                    <Layers className="i" />
                  )}
                  Merged PDF ({totalAttachedPages + 1}p)
                </button>
              )}

              <button
                type="button"
                onClick={handleExportWord}
                disabled={busyExport !== null}
                className={`cp-b ${attachedPdfs.length > 0 ? "" : "p"}`}
                id="wd"
                title="Download Microsoft Word (.docx)"
              >
                {busyExport === "word" ? (
                  <Loader2 className="i animate-spin" />
                ) : (
                  <FileCode className="i" />
                )}
                Word
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={busyExport !== null}
                className="cp-b"
                id="pd"
                title="Download PDF Document"
              >
                {busyExport === "pdf" ? (
                  <Loader2 className="i animate-spin" />
                ) : (
                  <Download className="i" />
                )}
                Cover PDF
              </button>

              <button
                type="button"
                onClick={handleExportJpg}
                disabled={busyExport !== null}
                className="cp-b"
                id="jp"
                title="Download High-Res JPG"
              >
                {busyExport === "jpg" ? (
                  <Loader2 className="i animate-spin" />
                ) : (
                  <FileImage className="i" />
                )}
                JPG
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="cp-b"
                id="pt"
                title="Direct 1-Page A4 Print Dialog"
              >
                <Printer className="i" />
                Print
              </button>
            </div>

            {/* View Switcher if Attached PDF is present */}
            {attachedPdfs.length > 0 && (
              <div className="flex gap-2 p-1.5 my-3 bg-[var(--sub)] rounded-2xl border border-[var(--bd)]">
                <button
                  type="button"
                  className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                    previewMode === "cover"
                      ? "bg-[var(--pri)] text-[var(--onpri)] shadow-sm"
                      : "text-[var(--mut)] hover:text-[var(--fg)]"
                  }`}
                  onClick={() => setPreviewMode("cover")}
                >
                  <FileText style={{ width: 15, height: 15 }} />
                  Cover Page (Page 1)
                </button>
                <button
                  type="button"
                  className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${
                    previewMode === "attached"
                      ? "bg-[var(--pri)] text-[var(--onpri)] shadow-sm"
                      : "text-[var(--mut)] hover:text-[var(--fg)]"
                  }`}
                  onClick={() => setPreviewMode("attached")}
                >
                  <FileCheck2 style={{ width: 15, height: 15 }} />
                  Attached Document{attachedPdfs.length > 1 ? `s (${attachedPdfs.length})` : ""} ({totalAttachedPages}p)
                </button>
              </div>
            )}

            {/* Paper Sheet Viewport with Scaling & Attached PDF live viewer */}
            <div className="cp-pw">
              {attachedPdfs.length > 0 && previewMode === "attached" && (
                <div className="w-full flex flex-col items-center" style={{ maxWidth: "860px" }}>
                  <AttachedPdfViewer
                    items={attachedPdfs.map((p) => ({
                      id: p.id,
                      name: p.name,
                      sizeStr: p.sizeStr,
                      pageCount: p.pageCount,
                      bytes: p.bytes,
                    }))}
                    activeId={activePreviewPdfId || attachedPdfs[0]?.id}
                    onSelectId={(id) => setActivePreviewPdfId(id)}
                    onAddMore={() => fileInputRef.current?.click()}
                    onRemoveItem={handleRemovePdf}
                    onDownloadMerged={handleExportMergedPdf}
                    isMerging={busyExport === "merged"}
                  />
                </div>
              )}

              <div
                ref={containerRef}
                className="cp-wr"
                id="wr"
                style={{
                  height: `${1123 * scale}px`,
                  position: attachedPdfs.length > 0 && previewMode === "attached" ? "absolute" : "relative",
                  opacity: attachedPdfs.length > 0 && previewMode === "attached" ? 0 : 1,
                  pointerEvents: attachedPdfs.length > 0 && previewMode === "attached" ? "none" : "auto",
                }}
              >
                {/* 1. Cover Page Sheet */}
                <article
                  id="pp"
                  ref={paperRef}
                  className="cp-pp"
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "0 0",
                  }}
                >
                  {/* Daffodil International University Official Logo */}
                  <img
                    className="logo"
                    alt="Daffodil International University"
                    src="data:image/png;base64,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"
                  />

                  {/* Document Title (Exact replica of theory-assignment-report.html) */}
                  <h1 className="cp-doc-title">
                    {reportTitle || "Theory Assignment Report"}
                  </h1>

                  {/* Rubric & Marking Table (Exact replica of theory-assignment-report.html) */}
                  {includeRubric && (
                    <table className="cp-rubric-table">
                      <colgroup>
                        <col style={{ width: "calc(112 * var(--u))" }} />
                        <col style={{ width: "calc(24 * var(--u))" }} />
                        <col style={{ width: "calc(71 * var(--u))" }} />
                        <col style={{ width: "calc(63 * var(--u))" }} />
                        <col style={{ width: "calc(54 * var(--u))" }} />
                        <col style={{ width: "calc(53 * var(--u))" }} />
                        <col style={{ width: "calc(44 * var(--u))" }} />
                      </colgroup>
                      <tbody>
                        <tr style={{ height: "calc(11 * var(--u))" }}>
                          <td colSpan={7} className="c">
                            {rubricHeader || "Only for the course Teacher"}
                          </td>
                        </tr>
                        <tr className="hd" style={{ height: "calc(34 * var(--u))" }}>
                          <td colSpan={2}></td>
                          <td className="l" style={{ paddingLeft: "calc(9 * var(--u))" }}>
                            Needs<br />Improvement
                          </td>
                          <td className="c">Developing</td>
                          <td className="c">Sufficient</td>
                          <td className="l" style={{ paddingLeft: "calc(8 * var(--u))" }}>
                            Above<br />Average
                          </td>
                          <td className="c t">
                            Total<br />Mark
                          </td>
                        </tr>
                        <tr style={{ height: "calc(15 * var(--u))" }}>
                          <td colSpan={2} className="c">
                            Allocate mark &amp; Percentage
                          </td>
                          <td className="c">25%</td>
                          <td className="c">50%</td>
                          <td className="c">75%</td>
                          <td className="c">100%</td>
                          <td className="c">{rubricTotal || 5}</td>
                        </tr>
                        <tr style={{ height: "calc(15 * var(--u))" }}>
                          <td className="l">{rubricCriteria[0]?.label || "Level of Content"}</td>
                          <td className="c">{rubricCriteria[0]?.maxMark ?? 1}</td>
                          <td></td><td></td><td></td><td></td><td></td>
                        </tr>
                        <tr style={{ height: "calc(14 * var(--u))" }}>
                          <td className="l">{rubricCriteria[1]?.label || "Development"}</td>
                          <td className="c">{rubricCriteria[1]?.maxMark ?? 2}</td>
                          <td></td><td></td><td></td><td></td><td></td>
                        </tr>
                        <tr style={{ height: "calc(14 * var(--u))" }}>
                          <td className="l">{rubricCriteria[2]?.label || "Spelling & Grammar"}</td>
                          <td className="c">{rubricCriteria[2]?.maxMark ?? 1}</td>
                          <td></td><td></td><td></td><td></td><td></td>
                        </tr>
                        <tr style={{ height: "calc(36 * var(--u))" }}>
                          <td className="l">{rubricCriteria[3]?.label || "Organisation and Formatting"}</td>
                          <td className="c">{rubricCriteria[3]?.maxMark ?? 1}</td>
                          <td></td><td></td><td></td><td></td><td></td>
                        </tr>
                        <tr style={{ height: "calc(17 * var(--u))" }}>
                          <td colSpan={6} className="r">Total obtained mark:</td>
                          <td></td>
                        </tr>
                        <tr style={{ height: "calc(74 * var(--u))" }}>
                          <td className="l">Comments:</td>
                          <td colSpan={6}></td>
                        </tr>
                      </tbody>
                    </table>
                  )}

                  {/* Metadata Fields (Exact coordinates from theory-assignment-report.html) */}
                  <div className="sem">
                    Semester: {semester === "__custom__" ? customSemester : (semester || "Summer 2026")}
                  </div>

                  {!isGroupAssignment ? (
                    <>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(428 * var(--u))" }}>
                        Student Name: {studentName}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(446 * var(--u))" }}>
                        Student ID: {studentId}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(469 * var(--u))" }}>
                        Batch: {batch}
                      </div>
                      <div className="ln" style={{ left: "calc(202 * var(--u))", top: "calc(469 * var(--u))" }}>
                        Section: {section}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(488 * var(--u))" }}>
                        Course Code: {courseCode}
                      </div>
                      <div className="ln" style={{ left: "calc(202 * var(--u))", top: "calc(488 * var(--u))" }}>
                        Course Name: {courseName}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(510 * var(--u))" }}>
                        Course Teacher Name: {teacherName}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(530 * var(--u))" }}>
                        Designation: {teacherDesignation}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(550 * var(--u))" }}>
                        Submission Date: {submissionDate || "……. /……/……."}
                      </div>
                    </>
                  ) : (
                    <>
                      <table
                        style={{
                          position: "absolute",
                          left: "calc(57 * var(--u))",
                          top: "calc(428 * var(--u))",
                          width: "calc(412 * var(--u))",
                          borderCollapse: "collapse",
                          fontSize: "calc(9 * var(--u))",
                          fontFamily: '"Times New Roman", Times, "Liberation Serif", serif',
                          color: "#000000",
                        }}
                      >
                        <tbody>
                          <tr style={{ height: "calc(16 * var(--u))" }}>
                            <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0 calc(4 * var(--u))", fontWeight: 700, width: "60%" }}>
                              Student Name
                            </td>
                            <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0 calc(4 * var(--u))", fontWeight: 700 }}>
                              Student ID
                            </td>
                          </tr>
                          {groupMembers
                            .filter((m) => m.name.trim() || m.id.trim())
                            .map((m, idx) => (
                              <tr key={idx} style={{ height: "calc(16 * var(--u))" }}>
                                <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0 calc(4 * var(--u))" }}>{m.name}</td>
                                <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0 calc(4 * var(--u))" }}>{m.id}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${432 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Batch: {batch}
                      </div>
                      <div className="ln" style={{ left: "calc(202 * var(--u))", top: `calc(${432 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Section: {section}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${452 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Course Code: {courseCode}
                      </div>
                      <div className="ln" style={{ left: "calc(202 * var(--u))", top: `calc(${452 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Course Name: {courseName}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${474 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Course Teacher Name: {teacherName}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${494 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Designation: {teacherDesignation}
                      </div>
                      <div className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${514 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        Submission Date: {submissionDate || "……. /……/……."}
                      </div>
                    </>
                  )}
                </article>
              </div>
            </div>
          </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
