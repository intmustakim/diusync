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
  Upload,
  Paperclip,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import { useTeachers, useDepartments, useCourseMappings } from "@/lib/db";
import coverPresets from "@/data/coverpage-presets.json";
import courseCatalog from "@/lib/course-catalog.json";
import {
  OFFICIAL_TEMPLATES,
  ALL_REPORT_OPTIONS,
  type ReportOption,
  type RubricCriterion,
} from "@/lib/coverpage-templates";
import {
  generateCoverPdfBytes,
  exportToPdf,
  exportToWord,
  exportToImage,
  triggerPrint,
  type CoverPageData,
  type GroupMember,
} from "@/lib/coverpage-export";
import {
  mergeCoverWithAssignmentPdf,
  stampWatermarkOnPdf,
  getPdfPageCount,
  downloadPdfBytes,
} from "@/lib/pdf-merger";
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

export default function CoverPageStudio() {
  const paperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Database hooks
  const { teachers: firebaseTeachers, loading: teachersLoading } = useTeachers();
  const { departments } = useDepartments();

  // Form State - Report & Semester
  const [selectedReportId, setSelectedReportId] = useState<string>("theory-assignment");
  const [reportTitle, setReportTitle] = useState("Theory Assignment Report");
  const [semester, setSemester] = useState(getCurrentSemester());
  const [customSemester, setCustomSemester] = useState("");

  // Attached Assignment PDF & Merger state
  const [attachedPdf, setAttachedPdf] = useState<{
    file: File;
    bytes: ArrayBuffer;
    pageCount: number;
    previewUrl: string;
  } | null>(null);
  const [removeCamScanner, setRemoveCamScanner] = useState(true);
  const [addWatermark, setAddWatermark] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Dropdown selection handler for all 12+ report types
  const handleSelectReportOption = (optionId: string) => {
    setSelectedReportId(optionId);
    if (optionId === "__custom__") {
      setSelectedTemplateId("custom");
      return;
    }
    const opt = ALL_REPORT_OPTIONS.find((o) => o.id === optionId);
    if (opt) {
      setReportTitle(opt.title);
      if (opt.isOfficialDocx) {
        setSelectedTemplateId(opt.id);
      } else {
        setSelectedTemplateId("custom");
      }
      setRubricHeader(opt.rubricHeader);
      setRubricCriteria(opt.criteria.map((c) => ({ ...c })));
      setIncludeRubric(true);
      toast.success(`Loaded "${opt.title}" (${opt.badge})`);
    }
  };

  const handleSelectTemplate = (templateId: string) => {
    handleSelectReportOption(templateId);
  };

  // PDF Attachment Handlers
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please upload a valid PDF document (.pdf)");
      return;
    }
    try {
      const bytes = await file.arrayBuffer();
      const pageCount = await getPdfPageCount(bytes);
      const previewUrl = URL.createObjectURL(file);
      setAttachedPdf({
        file,
        bytes,
        pageCount,
        previewUrl,
      });
      toast.success(`Attached "${file.name}" (${pageCount} pages)`);
    } catch (err) {
      console.error("Error reading PDF:", err);
      toast.error("Failed to read attached PDF document");
    }
  };

  const handleRemoveAttachedPdf = () => {
    if (attachedPdf?.previewUrl) {
      URL.revokeObjectURL(attachedPdf.previewUrl);
    }
    setAttachedPdf(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast("Assignment PDF removed");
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

  const handleExportPdf = async (coverOnly = false) => {
    if (!paperRef.current) return;
    setBusyExport("pdf");
    try {
      const cleanName = (courseCode || reportTitle || "DIU").replace(/[^a-zA-Z0-9_-]/g, "_");
      const coverBytes = await generateCoverPdfBytes(paperRef.current);

      if (attachedPdf && !coverOnly) {
        // Merge Cover Page + Attached Assignment PDF with CamScanner remover & DIUSync watermark
        const mergedBytes = await mergeCoverWithAssignmentPdf(
          coverBytes,
          attachedPdf.bytes,
          {
            removeCamScanner,
            watermarkText: addWatermark ? "edited form DIUSync.com/coverpage" : undefined,
          }
        );
        downloadPdfBytes(mergedBytes, `${cleanName}_Merged_Assignment.pdf`);
        toast.success(`Merged PDF downloaded (${attachedPdf.pageCount + 1} pages)!`);
      } else {
        // Export Cover Page only
        let finalBytes: Uint8Array;
        if (addWatermark) {
          finalBytes = await stampWatermarkOnPdf(coverBytes, "edited form DIUSync.com/coverpage");
        } else {
          finalBytes = new Uint8Array(coverBytes);
        }
        downloadPdfBytes(finalBytes, `${cleanName}_Coverpage.pdf`);
        toast.success("Cover page PDF downloaded!");
      }
    } catch (err) {
      console.error("PDF export error:", err);
      toast.error("Failed to generate PDF document");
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
      handleSelectReportOption("theory-assignment");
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
      handleRemoveAttachedPdf();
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
                className="cp-btn secondary"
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
                onClick={() => handleExportPdf(false)}
                disabled={busyExport !== null}
                className="cp-btn primary"
              >
                {busyExport === "pdf" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {attachedPdf
                  ? `Merged PDF (${attachedPdf.pageCount + 1} Pgs)`
                  : "Download PDF"}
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
            {/* Card 1: Official Required Templates & Report Title */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-2">
                <h2 className="cp-card-title mb-0">
                  <FileCheck2 className="i text-blue-500" />
                  DIU Cover Page Standards
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--pri)] text-[var(--onpri)]">
                  Official Standard
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mb-3">
                Select an official DIU template from the required student handbook or academic report type:
              </p>

              {/* 1. Main Report Title Dropdown with ALL Options */}
              <div className="cp-form-group">
                <label htmlFor="report-dropdown">
                  Document Type / Report Title <span className="req">*</span>
                </label>
                <div className="cp-select-wrapper">
                  <select
                    id="report-dropdown"
                    className="cp-select font-bold"
                    value={selectedReportId}
                    onChange={(e) => handleSelectReportOption(e.target.value)}
                  >
                    <optgroup label="Official DIU Required Templates (Student Handbook)">
                      {OFFICIAL_TEMPLATES.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.title} ({opt.badge})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Academic & Coursework Reports">
                      {ALL_REPORT_OPTIONS.filter((opt) => !opt.isOfficialDocx).map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.title} ({opt.badge})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Custom Document Title">
                      <option value="__custom__">Custom Title (Type your own...)</option>
                    </optgroup>
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              {/* 2. Editable Title Text Input */}
              <div className="cp-form-group">
                <label htmlFor="report-title-input">Title on Cover Sheet</label>
                <input
                  id="report-title-input"
                  type="text"
                  className="cp-input font-bold"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Theory Assignment Report 02"
                />
              </div>

              {/* 3. Quick 1-Click Official Required Templates */}
              <div className="mt-3 pt-3 border-t border-[var(--bd)]">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--mut)] mb-2 block">
                  Quick Official DIU Templates:
                </label>
                <div className="cp-templates-grid">
                  {OFFICIAL_TEMPLATES.map((tmpl) => {
                    const isSelected = selectedTemplateId === tmpl.id;
                    return (
                      <button
                        key={tmpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tmpl.id)}
                        className={`cp-template-card ${isSelected ? "active" : ""}`}
                      >
                        <div className="cp-template-top">
                          <span className="cp-template-badge">{tmpl.badge}</span>
                          <span className="cp-template-cat">{tmpl.category}</span>
                        </div>
                        <div className="cp-template-name">{tmpl.shortTitle}</div>
                        <div className="cp-template-desc">{tmpl.description}</div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleSelectReportOption("__custom__")}
                    className={`cp-template-card ${selectedTemplateId === "custom" ? "active" : ""}`}
                  >
                    <div className="cp-template-top">
                      <span className="cp-template-badge custom">Custom</span>
                      <span className="cp-template-cat">Other</span>
                    </div>
                    <div className="cp-template-name">Custom Report</div>
                    <div className="cp-template-desc">
                      Project, Term Paper, or custom criteria
                    </div>
                  </button>
                </div>
              </div>

              {/* 4. Semester Selector */}
              <div className="mt-4 pt-3 border-t border-[var(--bd)]">
                <div className="cp-form-group mb-0">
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

            {/* Card 6: Assignment PDF Attachment & Live Merger */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-2">
                <h2 className="cp-card-title mb-0">
                  <Paperclip className="i text-emerald-500" />
                  Assignment PDF &amp; Live Merger
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Smart PDF Tools
                </span>
              </div>
              <p className="text-xs text-[var(--mut)] mb-3">
                Attach your written/scanned assignment PDF to merge with Page 1 Cover Sheet into a single document:
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={handleFileSelected}
              />

              {!attachedPdf ? (
                <div
                  className="cp-upload-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  <Upload className="w-8 h-8 text-[var(--pri)] mb-2" />
                  <p className="font-bold text-sm text-[var(--fg)]">
                    Click or Drop Assignment PDF here
                  </p>
                  <p className="text-xs text-[var(--mut)] mt-1">
                    Supports CamScanner scans, typed PDFs &amp; multi-page assignments
                  </p>
                </div>
              ) : (
                <div className="cp-attached-pdf-box">
                  <div className="cp-attached-pdf-meta">
                    <div className="cp-attached-pdf-info">
                      <FileText className="w-6 h-6 text-red-500 shrink-0" />
                      <div>
                        <div className="cp-attached-pdf-title" title={attachedPdf.file.name}>
                          {attachedPdf.file.name}
                        </div>
                        <div className="cp-attached-pdf-sub">
                          {(attachedPdf.file.size / (1024 * 1024)).toFixed(2)} MB •{" "}
                          <strong className="text-[var(--fg)]">{attachedPdf.pageCount} Pages</strong>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--card)] border border-[var(--bd)] hover:bg-[var(--sub)] transition-colors"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveAttachedPdf}
                        className="p-1.5 text-[var(--mut)] hover:text-red-500 rounded-lg transition-colors"
                        title="Remove attached PDF"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Combined Pages Summary */}
                  <div className="cp-merged-badge-strip">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      Total Merged Document:{" "}
                      <strong>1 Cover Page</strong> + <strong>{attachedPdf.pageCount} Assignment Pages</strong> ={" "}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {attachedPdf.pageCount + 1} Pages Total
                      </strong>
                    </span>
                  </div>

                  {/* Watermark and CamScanner Options */}
                  <div className="space-y-2 mt-1">
                    <label className="cp-checkbox-card">
                      <input
                        type="checkbox"
                        checked={removeCamScanner}
                        onChange={(e) => setRemoveCamScanner(e.target.checked)}
                      />
                      <div>
                        <div className="title">Remove CamScanner Watermark</div>
                        <div className="desc">
                          Automatically erases &amp; masks the bottom &quot;Scanned with CamScanner&quot; watermark on all attached pages.
                        </div>
                      </div>
                    </label>

                    <label className="cp-checkbox-card">
                      <input
                        type="checkbox"
                        checked={addWatermark}
                        onChange={(e) => setAddWatermark(e.target.checked)}
                      />
                      <div>
                        <div className="title">Add DIUSync Verification Footer</div>
                        <div className="desc">
                          Stamps subtle footer watermark: &quot;edited form DIUSync.com/coverpage&quot; on every page.
                        </div>
                      </div>
                    </label>
                  </div>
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
                {attachedPdf && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {attachedPdf.pageCount + 1} Pages Merged
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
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
                  onClick={() => handleExportPdf(false)}
                  disabled={busyExport !== null}
                  className="cp-btn primary"
                  title={
                    attachedPdf
                      ? `Download Merged PDF (${attachedPdf.pageCount + 1} Pages)`
                      : "Download PDF Document"
                  }
                >
                  {busyExport === "pdf" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {attachedPdf
                    ? `Merged PDF (${attachedPdf.pageCount + 1} Pgs)`
                    : "PDF"}
                </button>

                {attachedPdf && (
                  <button
                    type="button"
                    onClick={() => handleExportPdf(true)}
                    disabled={busyExport !== null}
                    className="cp-btn secondary"
                    title="Download only Page 1 Cover Sheet"
                  >
                    Cover Only
                  </button>
                )}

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

                {/* Attached Assignment PDF Live Viewer */}
                {attachedPdf && (
                  <div className="attached-pdf-container">
                    <div className="attached-pdf-header-bar">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-red-400 shrink-0" />
                        <span className="truncate">
                          Pages 2–{attachedPdf.pageCount + 1}: Attached Assignment ({attachedPdf.file.name})
                        </span>
                      </div>
                      <span className="tag shrink-0">{attachedPdf.pageCount} Pages</span>
                    </div>

                    <iframe
                      src={`${attachedPdf.previewUrl}#toolbar=0`}
                      className="attached-pdf-frame"
                      title="Attached Assignment PDF Viewer"
                    />

                    <div className="attached-pdf-footer-note">
                      <span>
                        Watermark:{" "}
                        <strong className="text-[var(--fg)]">
                          {addWatermark
                            ? 'edited form DIUSync.com/coverpage'
                            : "Disabled"}
                        </strong>
                      </span>
                      <span>
                        CamScanner Removal:{" "}
                        <strong className="text-[var(--fg)]">
                          {removeCamScanner ? "Active (Bottom masked)" : "Disabled"}
                        </strong>
                      </span>
                    </div>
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
