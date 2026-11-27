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
  ALL_REPORT_OPTIONS,
  type OfficialCoverPageTemplate,
  type RubricCriterion,
} from "@/lib/coverpage-templates";
import { PDFDocument } from "pdf-lib";
import {
  exportToPdf,
  exportToWord,
  exportToImage,
  triggerPrint,
  type CoverPageData,
  type GroupMember,
} from "@/lib/coverpage-export";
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

function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function getTodayFormattedDate(): string {
  const d = new Date();
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return `${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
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
  const [customReportTitle, setCustomReportTitle] = useState("");
  const [semester, setSemester] = useState(getCurrentSemester());
  const [customSemester, setCustomSemester] = useState("");

  // Attached PDF State (Live Merger & Watermark Remover)
  const [attachedPdfFile, setAttachedPdfFile] = useState<File | null>(null);
  const [attachedPdfBytes, setAttachedPdfBytes] = useState<ArrayBuffer | null>(null);
  const [attachedPdfUrl, setAttachedPdfUrl] = useState<string | null>(null);
  const [attachedPdfPageCount, setAttachedPdfPageCount] = useState<number>(0);
  const [previewPages, setPreviewPages] = useState<string[]>([]);
  const [renderingPdfPreview, setRenderingPdfPreview] = useState(false);
  const [removeScannerWatermark, setRemoveScannerWatermark] = useState<boolean>(true);
  const [watermarkStripHeight, setWatermarkStripHeight] = useState<number>(32);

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

  const handleReportTitleChange = (val: string) => {
    if (val === "__custom__") {
      setSelectedTemplateId("custom");
      setReportTitle(customReportTitle || "Custom Report");
      return;
    }
    const tmpl = OFFICIAL_TEMPLATES.find((t) => t.title === val);
    if (tmpl) {
      setSelectedTemplateId(tmpl.id);
      setReportTitle(tmpl.title);
      setRubricHeader(tmpl.rubricHeader);
      setRubricCriteria(tmpl.criteria.map((c) => ({ ...c })));
      setIncludeRubric(true);
      toast.success(`Loaded official ${tmpl.shortTitle} (${tmpl.badge})`);
      return;
    }
    setSelectedTemplateId("custom");
    setReportTitle(val);
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId === "custom") {
      setReportTitle(customReportTitle || "Custom Report");
      return;
    }
    const tmpl = OFFICIAL_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      setReportTitle(tmpl.title);
      setRubricHeader(tmpl.rubricHeader);
      setRubricCriteria(tmpl.criteria.map((c) => ({ ...c })));
      setIncludeRubric(true);
      toast.success(`Loaded official ${tmpl.shortTitle} (${tmpl.badge})`);
    }
  };

  const handleAttachPdf = async (file: File) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please select a valid PDF file.");
      return;
    }
    try {
      setRenderingPdfPreview(true);
      const buffer = await file.arrayBuffer();
      let pageCount = 1;
      try {
        const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        pageCount = doc.getPageCount();
      } catch (e) {
        console.warn("Could not parse page count:", e);
      }
      setAttachedPdfFile(file);
      setAttachedPdfBytes(buffer);
      setAttachedPdfPageCount(pageCount);

      // Render actual high-res page images with pdfjs-dist
      const renderedList: string[] = [];
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
        const pdf = await loadingTask.promise;
        const total = pdf.numPages;

        for (let p = 1; p <= total; p++) {
          const page = await pdf.getPage(p);
          const unscaledViewport = page.getViewport({ scale: 1.0 });
          // Scale to fit 794px A4 sheet with 1.4x sharpness
          const renderScale = (794 / Math.max(10, unscaledViewport.width)) * 1.4;
          const viewport = page.getViewport({ scale: renderScale });

          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            await page.render({ canvasContext: ctx as any, viewport } as any).promise;
            renderedList.push(canvas.toDataURL("image/jpeg", 0.88));
          }
        }
      } catch (renderErr) {
        console.warn("Could not render page previews with pdfjs-dist:", renderErr);
      }

      setPreviewPages(renderedList);
      toast.success(`Attached "${file.name}" (${pageCount} pages)`);
    } catch (err) {
      console.error("PDF read error:", err);
      toast.error("Could not read PDF. It might be corrupted or protected.");
    } finally {
      setRenderingPdfPreview(false);
    }
  };

  const handleRemovePdf = () => {
    setAttachedPdfFile(null);
    setAttachedPdfBytes(null);
    setAttachedPdfUrl(null);
    setAttachedPdfPageCount(0);
    setPreviewPages([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast.info("Attached PDF removed");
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
  const [scale, setScale] = useState(1);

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

  // Compute responsive zoom scale for mobile/tablet
  useEffect(() => {
    function updateScale() {
      if (containerRef.current) {
        const availableWidth = containerRef.current.clientWidth - 24;
        if (availableWidth < 794) {
          setScale(Math.max(0.42, availableWidth / 794));
        } else {
          setScale(1);
        }
      }
    }
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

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
      const result = await exportToPdf(paperRef.current, {
        fileName: `${cleanName}_Coverpage.pdf`,
        attachedPdfBytes,
        removeScannerWatermark,
        watermarkStripHeight,
        addDiusyncWatermark: true,
        watermarkText: "edited form DIUSync.com/coverpage",
      });
      if (attachedPdfBytes && result.totalPages > 1) {
        toast.success(
          `Merged PDF downloaded! Cover page + ${result.totalPages - 1} assignment pages.`
        );
      } else {
        toast.success("Cover page PDF downloaded!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to export PDF");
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
      toast("Form reset to default");
    }
  };

  return (
    <div className="w-full bg-[var(--bg)] text-[var(--fg)]">
      <div className="cp-container">
        {/* Top Eyebrow & Hero */}
        <div className="cp-hero">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="cp-hero-eyebrow">
                <FileText className="i" />
                Official Academic Utility
              </span>
              <h1>
                Cover page <mark>studio</mark>
              </h1>
              <p>
                Generate official DIU assignment & lab report cover pages with real faculty and course data, instant Word (.docx), PDF, JPG & Print.
              </p>
            </div>

            {/* Quick Actions at Top Right */}
            <div className="cp-header-actions">
              <button
                type="button"
                onClick={handleClearAll}
                className="cp-btn secondary"
                title="Reset all fields"
              >
                <RotateCcw className="w-4 h-4" />
                Clear
              </button>

              <button
                type="button"
                onClick={handleExportWord}
                disabled={busyExport !== null}
                className="cp-btn primary"
              >
                {busyExport === "word" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileCode className="w-4 h-4" />
                )}
                Word (.docx)
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Panel Switcher */}
        <div className="cp-mt" role="group" aria-label="Panel Switcher">
          <button
            type="button"
            aria-pressed={mobilePanel === "edit"}
            onClick={() => setMobilePanel("edit")}
          >
            <Edit3 className="w-4 h-4" />
            Edit Details
          </button>
          <button
            type="button"
            aria-pressed={mobilePanel === "preview"}
            onClick={() => setMobilePanel("preview")}
          >
            <Eye className="w-4 h-4" />
            Live Cover Sheet
          </button>
        </div>

        {/* Main 2-Column Grid */}
        <div className="cp-grid">
          {/* Left Column: Form & Customization Controls */}
          <div
            className={`cp-form-panel ${
              mobilePanel === "preview" ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Card 1: Official Required Templates from docx & Report Title */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-2">
                <h2 className="cp-card-title mb-0">
                  <FileCheck2 className="i text-blue-500" />
                  Report Title &amp; Standard
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--pri)] text-[var(--onpri)]">
                  Official Standard
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mb-3">
                Select from official DIU required templates or choose any academic report type:
              </p>

              {/* The primary dropdown requested by the user */}
              <div className="cp-form-group">
                <label htmlFor="report-title-select">
                  Report Title / Template <span className="req">*</span>
                </label>
                <div className="cp-select-wrapper">
                  <select
                    id="report-title-select"
                    className="cp-select font-semibold"
                    value={
                      ALL_REPORT_OPTIONS.some((opt) => opt.value === reportTitle)
                        ? reportTitle
                        : "__custom__"
                    }
                    onChange={(e) => handleReportTitleChange(e.target.value)}
                  >
                    <optgroup label="Official Required Cover Pages (Student Handbook)">
                      {OFFICIAL_TEMPLATES.map((tmpl) => (
                        <option key={tmpl.id} value={tmpl.title}>
                          {tmpl.title} ({tmpl.badge})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other Academic Reports">
                      {OTHER_REPORT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                      <option value="__custom__">Other / Custom Report Title...</option>
                    </optgroup>
                  </select>
                  <ChevronDown className="i" />
                </div>

                {/* Show custom text input when __custom__ or not in standard list */}
                {(selectedTemplateId === "custom" ||
                  !ALL_REPORT_OPTIONS.some((opt) => opt.value === reportTitle && opt.value !== "__custom__")) && (
                  <input
                    id="custom-report-title-input"
                    type="text"
                    className="cp-input mt-2"
                    placeholder="Type custom report title (e.g. Capstone Project Final Report)"
                    value={customReportTitle || reportTitle}
                    onChange={(e) => {
                      setCustomReportTitle(e.target.value);
                      setReportTitle(e.target.value);
                    }}
                  />
                )}
              </div>

              {/* Quick Template Switcher Pills */}
              <div className="mt-3">
                <label className="text-[11px] font-bold text-[var(--mut)] uppercase tracking-wider block mb-1.5">
                  Official Handbook Templates:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OFFICIAL_TEMPLATES.map((tmpl) => {
                    const isSelected = selectedTemplateId === tmpl.id;
                    return (
                      <button
                        key={tmpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tmpl.id)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-[var(--pri)] bg-[var(--pri)]/10 text-[var(--fg)] shadow-sm font-bold"
                            : "border-[var(--bd)] bg-[var(--card)] hover:border-[var(--pri)]/50 text-[var(--mut)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-extrabold px-1.5 py-0.5 rounded bg-[var(--pri)] text-[var(--onpri)]">
                            {tmpl.badge}
                          </span>
                          <span className="uppercase text-[9px] font-bold opacity-75">{tmpl.category}</span>
                        </div>
                        <div className="text-xs font-semibold mt-1 text-[var(--fg)] truncate">
                          {tmpl.shortTitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Semester Input */}
              <div className="mt-4 pt-3 border-t border-[var(--bd)] space-y-3">
                <div className="cp-form-group">
                  <label htmlFor="semester-select">
                    Semester <span className="req">*</span>
                  </label>
                  <div className="cp-select-wrapper">
                    <select
                      id="semester-select"
                      className="cp-select"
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
                      className="cp-input mt-2"
                      placeholder="Type custom semester (e.g. Summer 2026)"
                      value={customSemester}
                      onChange={(e) => setCustomSemester(e.target.value)}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Card: Assignment PDF (Live Merger & Watermark Cleaner) */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-2">
                <h2 className="cp-card-title mb-0">
                  <FileText className="i text-red-500" />
                  Assignment PDF
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                  Auto-Merge
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mb-3">
                Attach your assignment PDF. It will automatically merge after the cover page into one complete document.
              </p>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAttachPdf(file);
                }}
              />

              {!attachedPdfFile ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 border border-dashed border-[var(--bd)] rounded-xl text-xs font-bold text-[var(--fg)] hover:border-[var(--pri)] hover:bg-[var(--pri)]/5 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[var(--pri)]" />
                  Attach Assignment PDF
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-6 h-6 text-red-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--fg)] truncate">
                          {attachedPdfFile.name}
                        </div>
                        <div className="text-[11px] text-[var(--mut)]">
                          {formatFileSize(attachedPdfFile.size)} • {attachedPdfPageCount} pages attached
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-1.5 rounded-lg text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--card)] transition-colors text-xs font-semibold cursor-pointer"
                        title="Change PDF"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePdf}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        title="Remove PDF"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Watermark Remover & DIUSync watermark controls */}
              <div className="mt-4 pt-3 border-t border-[var(--bd)] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={removeScannerWatermark}
                        onChange={(e) => setRemoveScannerWatermark(e.target.checked)}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-0"
                      />
                      Remove Scanner Watermark
                    </label>
                    <p className="text-[11px] text-[var(--mut)] mt-0.5 ml-5.5">
                      Cleans bottom &quot;Scanned with CamScanner / TapScanner&quot; watermark strip on all attached pages.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 shrink-0">
                    Cleaner
                  </span>
                </div>

                {removeScannerWatermark && (
                  <div className="flex items-center justify-between text-xs bg-[var(--sub)] p-2 rounded-lg border border-[var(--bd)]">
                    <span className="text-[11px] text-[var(--mut)]">Bottom Wipe Height:</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="range"
                        min="20"
                        max="48"
                        value={watermarkStripHeight}
                        onChange={(e) => setWatermarkStripHeight(Number(e.target.value))}
                        className="w-20 accent-blue-600"
                      />
                      <span className="text-[11px] font-bold text-[var(--fg)] w-8 text-right">
                        {watermarkStripHeight}pt
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-blue-500/5 border border-blue-500/15 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
                  <span className="text-[11px] text-[var(--mut)] leading-tight">
                    Final merged PDF will include footer watermark: <b className="text-[var(--fg)]">edited form DIUSync.com/coverpage</b>
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Department & Course (Linked with Question Bank API) */}
            <div className="cp-card">
              <h2 className="cp-card-title">
                <GraduationCap className="i" />
                Department & Course
              </h2>

              {/* Department Selector */}
              <div className="cp-form-group">
                <label htmlFor="dept-select">DIU Department</label>
                <div className="cp-select-wrapper">
                  <select
                    id="dept-select"
                    className="cp-select"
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
                          {dept.shortName || key.toUpperCase()} — {dept.name}
                        </option>
                      )
                    )}
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              {/* Course Searchable Combobox from Question Bank API */}
              <div className="cp-form-group">
                <label>
                  Select Course (Question Bank & Routine)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="cp-input"
                    placeholder={
                      loadingQbCourses
                        ? "Loading courses from Question Bank..."
                        : "Search course code or name..."
                    }
                    value={courseSearchQuery}
                    onFocus={() => setCourseDropdownOpen(true)}
                    onChange={(e) => {
                      setCourseSearchQuery(e.target.value);
                      setCourseDropdownOpen(true);
                    }}
                  />
                  {courseDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setCourseDropdownOpen(false)}
                      />
                      <div className="cp-combobox-menu">
                        {filteredCourses.length === 0 ? (
                          <div className="p-3 text-xs text-center text-[var(--mut)]">
                            No matching courses found. You can enter details manually below.
                          </div>
                        ) : (
                          filteredCourses.map((c, i) => (
                            <div
                              key={`${c.code}-${c.name}-${i}`}
                              className="cp-combobox-item"
                              onClick={() => {
                                if (c.code) setCourseCode(c.code);
                                setCourseName(c.name);
                                setCourseSearchQuery(
                                  c.code ? `${c.code} - ${c.name}` : c.name
                                );
                                setCourseDropdownOpen(false);
                              }}
                            >
                              <b>{c.code ? `${c.code} — ${c.name}` : c.name}</b>
                              <span>{selectedDeptKey.toUpperCase()} Course</span>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="cp-row">
                <div className="cp-form-group">
                  <label htmlFor="input-course-code">
                    Course Code <span className="req">*</span>
                  </label>
                  <input
                    id="input-course-code"
                    type="text"
                    className="cp-input"
                    placeholder="e.g. CSE 221"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                  />
                </div>
                <div className="cp-form-group">
                  <label htmlFor="input-course-name">
                    Course Name <span className="req">*</span>
                  </label>
                  <input
                    id="input-course-name"
                    type="text"
                    className="cp-input"
                    placeholder="e.g. Algorithms"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Student Details */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="cp-card-title mb-0">
                  <User className="i" />
                  Student Details
                </h2>
                {/* Single / Group Toggle */}
                <div className="flex bg-[var(--sub)] p-1 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setIsGroupAssignment(false)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      !isGroupAssignment
                        ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                        : "text-[var(--mut)]"
                    }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGroupAssignment(true)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      isGroupAssignment
                        ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                        : "text-[var(--mut)]"
                    }`}
                  >
                    Group
                  </button>
                </div>
              </div>

              {!isGroupAssignment ? (
                <>
                  <div className="cp-form-group">
                    <label htmlFor="input-student-name">
                      Student Name <span className="req">*</span>
                    </label>
                    <input
                      id="input-student-name"
                      type="text"
                      className="cp-input"
                      placeholder="Enter student's full name"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                    />
                  </div>

                  <div className="cp-form-group">
                    <label htmlFor="input-student-id">
                      Student ID <span className="req">*</span>
                    </label>
                    <input
                      id="input-student-id"
                      type="text"
                      className="cp-input"
                      placeholder="e.g. 221-15-5432"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                    />
                  </div>

                  <div className="cp-row">
                    <div className="cp-form-group">
                      <label htmlFor="input-batch">
                        Batch <span className="req">*</span>
                      </label>
                      <input
                        id="input-batch"
                        type="text"
                        className="cp-input"
                        placeholder="e.g. 60th or 48"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                      />
                    </div>
                    <div className="cp-form-group">
                      <label htmlFor="input-section">
                        Section <span className="req">*</span>
                      </label>
                      <input
                        id="input-section"
                        type="text"
                        className="cp-input"
                        placeholder="e.g. D or K"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-[var(--mut)] mb-2 font-medium">
                    Add group members who contributed to this assignment:
                  </div>
                  {groupMembers.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[var(--sub)] border border-[var(--bd)] rounded-xl relative space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--fg)]">
                          Member #{idx + 1}
                        </span>
                        {groupMembers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setGroupMembers(groupMembers.filter((_, i) => i !== idx))
                            }
                            className="text-red-500 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          className="cp-input text-xs h-9"
                          placeholder="Student Name"
                          value={m.name}
                          onChange={(e) => {
                            const updated = [...groupMembers];
                            updated[idx].name = e.target.value;
                            setGroupMembers(updated);
                          }}
                        />
                        <input
                          type="text"
                          className="cp-input text-xs h-9"
                          placeholder="Student ID"
                          value={m.id}
                          onChange={(e) => {
                            const updated = [...groupMembers];
                            updated[idx].id = e.target.value;
                            setGroupMembers(updated);
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          className="cp-input text-xs h-9"
                          placeholder="Batch (e.g. 48)"
                          value={m.batch}
                          onChange={(e) => {
                            const updated = [...groupMembers];
                            updated[idx].batch = e.target.value;
                            setGroupMembers(updated);
                          }}
                        />
                        <input
                          type="text"
                          className="cp-input text-xs h-9"
                          placeholder="Section (e.g. K)"
                          value={m.section}
                          onChange={(e) => {
                            const updated = [...groupMembers];
                            updated[idx].section = e.target.value;
                            setGroupMembers(updated);
                          }}
                        />
                      </div>
                    </div>
                  ))}

                  {groupMembers.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        setGroupMembers([
                          ...groupMembers,
                          { name: "", id: "", batch: "", section: "" },
                        ])
                      }
                      className="w-full py-2 border border-dashed border-[var(--bd)] rounded-xl text-xs font-bold text-[var(--mut)] hover:text-[var(--fg)] hover:border-[var(--fg)] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Member
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Card 4: Faculty & Submission (Linked with Firebase Teachers) */}
            <div className="cp-card">
              <h2 className="cp-card-title">
                <Users className="i" />
                Faculty & Submission
              </h2>

              {/* Searchable Teacher Combobox from Firebase */}
              <div className="cp-form-group">
                <label>
                  Select Faculty / Teacher (Firebase Directory)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="cp-input"
                    placeholder={
                      teachersLoading
                        ? "Loading teachers from Firebase..."
                        : "Search teacher by name or initial..."
                    }
                    value={teacherSearchQuery}
                    onFocus={() => setTeacherDropdownOpen(true)}
                    onChange={(e) => {
                      setTeacherSearchQuery(e.target.value);
                      setTeacherDropdownOpen(true);
                    }}
                  />
                  {teacherDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setTeacherDropdownOpen(false)}
                      />
                      <div className="cp-combobox-menu">
                        {filteredTeachers.length === 0 ? (
                          <div className="p-3 text-xs text-center text-[var(--mut)]">
                            No faculty members found. You can enter details manually below.
                          </div>
                        ) : (
                          filteredTeachers.map((t, i) => (
                            <div
                              key={`${t.name}-${i}`}
                              className="cp-combobox-item"
                              onClick={() => {
                                setTeacherName(t.name);
                                setTeacherDesignation(t.designation);
                                setTeacherSearchQuery(
                                  t.initial ? `${t.name} (${t.initial})` : t.name
                                );
                                setTeacherDropdownOpen(false);
                              }}
                            >
                              <b>
                                {t.name}
                                {t.initial && ` (${t.initial})`}
                              </b>
                              <span>
                                {t.designation}
                                {t.department && ` · ${t.department.toUpperCase()}`}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="cp-form-group">
                <label htmlFor="input-teacher-name">
                  Course Teacher Name <span className="req">*</span>
                </label>
                <input
                  id="input-teacher-name"
                  type="text"
                  className="cp-input"
                  placeholder="Enter teacher's name"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                />
              </div>

              <div className="cp-row">
                <div className="cp-form-group">
                  <label htmlFor="select-designation">Designation Preset</label>
                  <div className="cp-select-wrapper">
                    <select
                      id="select-designation"
                      className="cp-select"
                      value={
                        DESIGNATION_PRESETS.includes(teacherDesignation)
                          ? teacherDesignation
                          : ""
                      }
                      onChange={(e) => setTeacherDesignation(e.target.value)}
                    >
                      <option value="">-- Choose Designation --</option>
                      {DESIGNATION_PRESETS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="i" />
                  </div>
                </div>

                <div className="cp-form-group">
                  <label htmlFor="input-designation">
                    Designation <span className="req">*</span>
                  </label>
                  <input
                    id="input-designation"
                    type="text"
                    className="cp-input"
                    placeholder="e.g. Assistant Professor"
                    value={teacherDesignation}
                    onChange={(e) => setTeacherDesignation(e.target.value)}
                  />
                </div>
              </div>

              <div className="cp-form-group">
                <label htmlFor="input-submission-date">
                  Submission Date <span className="req">*</span>
                </label>
                <input
                  id="input-submission-date"
                  type="text"
                  className="cp-input"
                  placeholder="……. /……/……."
                  value={submissionDate}
                  onChange={(e) => setSubmissionDate(e.target.value)}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setSubmissionDate(getTodayFormattedDate())}
                    className="cp-chip on"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmissionDate("……. /……/…….")}
                    className="cp-chip"
                  >
                    Blank Dotted
                  </button>
                </div>
              </div>
            </div>

            {/* Card 5: Marking Rubric Table Customization */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="cp-card-title mb-0">
                  <Layers className="i" />
                  Evaluation Rubric Table
                </h2>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[var(--fg)]">
                  <input
                    type="checkbox"
                    checked={includeRubric}
                    onChange={(e) => setIncludeRubric(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-0"
                  />
                  Include Rubric
                </label>
              </div>

              {includeRubric && (
                <div className="space-y-3 mt-3 pt-3 border-t border-[var(--bd)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--fg)]">
                      Total Rubric Mark:{" "}
                      <span className="px-2 py-0.5 rounded-md bg-[var(--pri)] text-[var(--onpri)] font-extrabold ml-1">
                        {rubricTotal} Marks
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleResetRubricToTemplate}
                      className="text-[11px] font-bold text-[var(--pri)] hover:underline flex items-center gap-1"
                      title="Reset criteria to official template standards"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset to Official
                    </button>
                  </div>

                  {/* Header Title in Table */}
                  <div className="cp-form-group">
                    <label className="text-[11px] text-[var(--mut)]">
                      Table Header Banner
                    </label>
                    <input
                      type="text"
                      className="cp-input h-8 text-xs font-semibold"
                      value={rubricHeader}
                      onChange={(e) => setRubricHeader(e.target.value)}
                      placeholder="Only for the course Teacher"
                    />
                  </div>

                  {/* Dynamic Criteria Rows */}
                  <div className="space-y-2">
                    <label className="text-[11px] text-[var(--mut)] block">
                      Criteria &amp; Allocated Marks
                    </label>
                    {rubricCriteria.map((crit, idx) => (
                      <div key={crit.id || idx} className="cp-criterion-row">
                        <input
                          type="text"
                          className="cp-input h-8 text-xs flex-1"
                          value={crit.label}
                          onChange={(e) =>
                            handleUpdateCriterion(idx, "label", e.target.value)
                          }
                          placeholder="Criterion name"
                        />
                        <div className="flex items-center gap-1 w-20">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            className="cp-input h-8 text-xs font-bold text-center w-14"
                            value={crit.maxMark}
                            onChange={(e) =>
                              handleUpdateCriterion(
                                idx,
                                "maxMark",
                                parseInt(e.target.value, 10) || 0
                              )
                            }
                          />
                          <span className="text-[11px] text-[var(--mut)]">mk</span>
                        </div>
                        {rubricCriteria.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveCriterion(idx)}
                            className="p-1.5 text-[var(--mut)] hover:text-red-500 rounded-lg transition-colors"
                            title="Remove criterion"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddCriterion}
                    className="w-full py-1.5 border border-dashed border-[var(--bd)] rounded-xl text-xs font-bold text-[var(--mut)] hover:text-[var(--fg)] hover:border-[var(--fg)] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Criterion Row
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live A4 Paper Sheet Preview & Actions */}
          <div
            className={`cp-preview-column ${
              mobilePanel === "edit" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Action Toolbar */}
            <div className="cp-toolbar">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                  Live Preview (A4)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportWord}
                  disabled={busyExport !== null}
                  className="cp-btn primary"
                  title="Download Microsoft Word (.docx)"
                >
                  {busyExport === "word" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileCode className="w-4 h-4" />
                  )}
                  Word (.docx)
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={busyExport !== null}
                  className="cp-btn secondary"
                  title="Download PDF Document"
                >
                  {busyExport === "pdf" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  PDF
                </button>

                <button
                  type="button"
                  onClick={handleExportJpg}
                  disabled={busyExport !== null}
                  className="cp-btn secondary"
                  title="Download High-Res JPG"
                >
                  {busyExport === "jpg" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileImage className="w-4 h-4" />
                  )}
                  JPG
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="cp-btn secondary"
                  title="Direct 1-Page A4 Print Dialog"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
              </div>
            </div>

            {/* Paper Sheet Viewport with Scaling */}
            <div ref={containerRef} className="cp-paper-viewport">
              <div
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: "top center",
                  marginBottom: scale < 1 ? `-${1123 * (1 - scale)}px` : "0px",
                }}
              >
                {/* ============================================================== */}
                {/* THE AUTHENTIC WORD REPLICA PAPER SHEET (Exact 1:1 replica)     */}
                {/* ============================================================== */}
                <article
                  id="paper-sheet"
                  ref={paperRef}
                  className="paper-sheet"
                >
                  {/* Daffodil International University Official Logo */}
                  <div className="doc-logo-container">
                    <img
                      src="/diu_coverpage_logo.png"
                      alt="Daffodil International University"
                      className="doc-logo"
                    />
                  </div>

                  {/* Document Title (30pt Calibri bold) */}
                  <h1 className="doc-title">{reportTitle || "Theory Assignment Report"}</h1>

                  {/* Rubric & Marking Table (Exact 1:1 Word Replica) */}
                  {includeRubric && (
                    <div className="rubric-table-wrapper">
                      <table
                        className="rubric-table"
                        border={1}
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          border: "1.5px solid #000000",
                          tableLayout: "fixed",
                          fontFamily: "'Times New Roman', Times, serif",
                          backgroundColor: "#ffffff",
                        }}
                      >
                        <colgroup>
                          <col style={{ width: "26.44%" }} />
                          <col style={{ width: "5.89%" }} />
                          <col style={{ width: "16.67%" }} />
                          <col style={{ width: "15.09%" }} />
                          <col style={{ width: "13.07%" }} />
                          <col style={{ width: "12.64%" }} />
                          <col style={{ width: "10.20%" }} />
                        </colgroup>
                        <tbody>
                          {/* Row 0: Header */}
                          <tr>
                            <th
                              colSpan={7}
                              className="rubric-header-title"
                              style={{
                                border: "1px solid #000000",
                                fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif",
                                fontSize: "13pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "5px 6px",
                              }}
                            >
                              {rubricHeader || "Only for the course Teacher"}
                            </th>
                          </tr>

                          {/* Row 1: Column Headings */}
                          <tr>
                            <td colSpan={2} style={{ border: "1px solid #000000" }} />
                            <th
                              className="rubric-col-heading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Needs
                              <br />
                              Improvement
                            </th>
                            <th
                              className="rubric-col-heading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Developing
                            </th>
                            <th
                              className="rubric-col-heading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Sufficient
                            </th>
                            <th
                              className="rubric-col-heading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Above
                              <br />
                              Average
                            </th>
                            <th
                              className="rubric-col-heading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Total
                              <br />
                              Mark
                            </th>
                          </tr>

                          {/* Row 2: Subheadings / Percentages */}
                          <tr>
                            <td
                              colSpan={2}
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              Allocate mark &amp; Percentage
                            </td>
                            <td
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              25%
                            </td>
                            <td
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              50%
                            </td>
                            <td
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              75%
                            </td>
                            <td
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              100%
                            </td>
                            <td
                              className="rubric-subheading"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "9.5pt",
                                fontWeight: "bold",
                                textAlign: "center",
                                padding: "4px 2px",
                              }}
                            >
                              {rubricTotal}
                            </td>
                          </tr>

                          {/* Dynamic Criteria Rows (Matching docx: Theory / Lab / Final / Custom) */}
                          {rubricCriteria.map((crit, idx) => (
                            <tr key={crit.id || idx}>
                              <td
                                className="criteria-title"
                                style={{
                                  border: "1px solid #000000",
                                  fontSize: "10.5pt",
                                  fontWeight: "bold",
                                  padding: "4px 6px",
                                }}
                              >
                                {crit.label}
                              </td>
                              <td
                                className="criteria-mark-max"
                                style={{
                                  border: "1px solid #000000",
                                  fontSize: "11pt",
                                  fontWeight: "bold",
                                  textAlign: "center",
                                  padding: "4px 2px",
                                }}
                              >
                                {crit.maxMark}
                              </td>
                              <td style={{ border: "1px solid #000000" }} />
                              <td style={{ border: "1px solid #000000" }} />
                              <td style={{ border: "1px solid #000000" }} />
                              <td style={{ border: "1px solid #000000" }} />
                              <td style={{ border: "1px solid #000000" }} />
                            </tr>
                          ))}

                          {/* Total Obtained Mark */}
                          <tr>
                            <td
                              colSpan={6}
                              className="total-obtained-title"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "10.5pt",
                                fontWeight: "bold",
                                textAlign: "right",
                                padding: "5px 8px",
                              }}
                            >
                              Total obtained mark
                            </td>
                            <td style={{ border: "1px solid #000000" }} />
                          </tr>

                          {/* Comments */}
                          <tr>
                            <td
                              className="comments-title"
                              style={{
                                border: "1px solid #000000",
                                fontSize: "10.5pt",
                                fontWeight: "bold",
                                verticalAlign: "top",
                                padding: "6px",
                              }}
                            >
                              Comments
                            </td>
                            <td
                              colSpan={6}
                              className="comments-cell"
                              style={{
                                border: "1px solid #000000",
                                height: "75px",
                                verticalAlign: "top",
                              }}
                            />
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Student & Course Details Section (Exact Word 1:1 Replica) */}
                  <div className="student-info-section">
                    {/* Semester */}
                    <div className="info-semester">
                      <span className="info-label">Semester:</span>
                      <span className="info-val">
                        {semester === "__custom__"
                          ? customSemester || "Fall 2026"
                          : semester}
                      </span>
                    </div>

                    {/* Single vs Group Student info */}
                    {!isGroupAssignment ? (
                      <>
                        <div className="info-line">
                          <span className="info-label">Student Name:</span>
                          <span className="info-val">{studentName}</span>
                        </div>

                        <div className="info-line">
                          <span className="info-label">Student ID:</span>
                          <span className="info-val">{studentId}</span>
                        </div>

                        <div className="info-row-split">
                          <div className="info-col-left">
                            <span className="info-label">Batch:</span>
                            <span className="info-val">{batch}</span>
                          </div>
                          <div className="info-col-right">
                            <span className="info-label">Section:</span>
                            <span className="info-val">{section}</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <table className="cp-group-table">
                        <thead>
                          <tr>
                            <th style={{ width: "8%" }}>SL</th>
                            <th style={{ width: "42%" }}>Student Name</th>
                            <th style={{ width: "26%" }}>Student ID</th>
                            <th style={{ width: "24%" }}>Batch &amp; Section</th>
                          </tr>
                        </thead>
                        <tbody>
                          {groupMembers
                            .filter((m) => m.name.trim() || m.id.trim())
                            .map((m, idx) => (
                              <tr key={idx}>
                                <td style={{ textAlign: "center" }}>{idx + 1}</td>
                                <td>{m.name}</td>
                                <td style={{ textAlign: "center" }}>{m.id}</td>
                                <td style={{ textAlign: "center" }}>
                                  {m.batch || batch} ({m.section || section})
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    )}

                    {/* Course Code & Name Split Row */}
                    <div className="info-row-split">
                      <div className="info-col-left">
                        <span className="info-label">Course Code:</span>
                        <span className="info-val">{courseCode}</span>
                      </div>
                      <div className="info-col-right">
                        <span className="info-label">Course Name:</span>
                        <span className="info-val" id="preview-course-name">
                          {courseName}
                        </span>
                      </div>
                    </div>

                    {/* Teacher Details */}
                    <div className="info-line">
                      <span className="info-label">Course Teacher Name:</span>
                      <span className="info-val">{teacherName}</span>
                    </div>

                    <div className="info-line">
                      <span className="info-label">Designation:</span>
                      <span className="info-val">{teacherDesignation}</span>
                    </div>

                    {/* Submission Date */}
                    <div className="info-line">
                      <span className="info-label">Submission Date:</span>
                      <span className="info-val">
                        {submissionDate || "……. /……/……."}
                      </span>
                    </div>
                  </div>
                </article>

                {/* Live Attached Assignment PDF Container */}
                {!attachedPdfFile ? (
                  <div
                    className="box-add-pdf"
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    title="Click to attach your assignment PDF"
                  >
                    <div className="box-add-pdf-icon">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="box-add-pdf-title">Add Assignment PDF</div>
                    <div className="box-add-pdf-sub">
                      কভার পেজের পরে আপনার অ্যাসাইনমেন্ট PDF স্বয়ংক্রিয়ভাবে মার্জ হবে এবং লাইভ দেখা যাবে
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    {/* Attached PDF Controls Bar */}
                    <div className="attached-pdf-controls-bar">
                      <div className="attached-pdf-controls-info">
                        <FileText className="w-6 h-6 text-red-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="attached-filename">{attachedPdfFile.name}</div>
                          <div className="attached-meta">
                            {formatFileSize(attachedPdfFile.size)} • {attachedPdfPageCount} pages • Ready to merge
                          </div>
                        </div>
                      </div>
                      <div className="attached-pdf-controls-btns">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="cp-btn secondary text-xs py-1 px-3 cursor-pointer"
                          title="Change PDF"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Change PDF
                        </button>
                        <button
                          type="button"
                          onClick={handleRemovePdf}
                          className="cp-btn secondary text-xs py-1 px-3 text-red-500 hover:text-red-600 cursor-pointer"
                          title="Remove PDF"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>

                    {/* Loading State during PDF rendering */}
                    {renderingPdfPreview && (
                      <div className="w-[794px] min-h-[220px] rounded-xl border border-[var(--bd)] bg-[var(--card)] flex flex-col items-center justify-center gap-3 p-8 shadow-sm mt-4">
                        <Loader2 className="w-8 h-8 animate-spin text-[var(--pri)]" />
                        <div className="text-sm font-bold text-[var(--fg)]">
                          Rendering attached assignment pages...
                        </div>
                        <div className="text-xs text-[var(--mut)]">
                          Generating live multi-page document view
                        </div>
                      </div>
                    )}

                    {/* Multi-Page Stream of the Attached Document */}
                    {!renderingPdfPreview && previewPages.length > 0 && (
                      <div className="attached-pdf-pages-container">
                        {previewPages.map((dataUrl, idx) => (
                          <div
                            key={idx}
                            className="pdf-attached-page-sheet"
                            data-page-number={idx + 2}
                          >
                            <div className="pdf-page-number-tag">
                              Page {idx + 2}
                            </div>
                            <img
                              src={dataUrl}
                              alt={`Page ${idx + 2}`}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Fallback Cards if canvas render is loading or unavailable */}
                    {!renderingPdfPreview && previewPages.length === 0 && attachedPdfFile && (
                      <div className="attached-pdf-pages-container">
                        {Array.from({ length: attachedPdfPageCount || 1 }).map((_, idx) => (
                          <div
                            key={idx}
                            className="pdf-attached-page-sheet flex flex-col items-center justify-center gap-3 p-8 text-center"
                            data-page-number={idx + 2}
                          >
                            <div className="pdf-page-number-tag">
                              Page {idx + 2}
                            </div>
                            <FileText className="w-16 h-16 text-red-500/80 mb-2" />
                            <div className="text-base font-bold text-slate-800">
                              Page {idx + 2} of {attachedPdfPageCount + 1}
                            </div>
                            <div className="text-xs text-slate-500 max-w-sm">
                              {attachedPdfFile.name} • Attached and ready to merge with cover page upon download.
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
