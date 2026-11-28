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
                <div className="w-full flex flex-col items-center" style={{ maxWidth: "660px" }}>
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
                  <div
                    style={{
                      padding: "56px 56px 40px",
                      height: "100%",
                      position: "relative",
                      boxSizing: "border-box",
                      fontFamily: "'Times New Roman', Times, serif",
                      color: "#000000",
                      background: "#ffffff",
                    }}
                  >
                    {/* Daffodil International University Official Logo */}
                    <div style={{ display: "flex", justifyContent: "center", marginBottom: "14px" }}>
                      <img
                        src="/diu_coverpage_logo.png"
                        alt="Daffodil International University"
                        style={{ width: "250px", height: "66px", objectFit: "contain" }}
                      />
                    </div>

                    {/* Document Title (Exact 27pt Calibri Bold from docx) */}
                    <div
                      style={{
                        textAlign: "center",
                        fontSize: "36px",
                        fontWeight: 700,
                        fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif",
                        color: "#000000",
                        lineHeight: 1.15,
                        marginBottom: "16px",
                      }}
                    >
                      {reportTitle || "Theory Assignment Report"}
                    </div>

                    {/* Rubric & Marking Table (Exact docx proportions, balanced vertical/horizontal centering) */}
                    {includeRubric && (
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontFamily: "'Times New Roman', Times, serif",
                          color: "#000000",
                          backgroundColor: "#ffffff",
                        }}
                      >
                        <tbody>
                          {/* Row 0: Header Banner (Calibri Bold Centered) */}
                          <tr style={{ height: "30px" }}>
                            <td
                              colSpan={7}
                              style={{
                                border: "1px solid #000000",
                                height: "30px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "30px",
                                  fontWeight: 700,
                                  fontSize: "15px",
                                  fontFamily: "Calibri, Arial, sans-serif",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  {rubricHeader || "Only for the course Teacher"}
                                </span>
                              </div>
                            </td>
                          </tr>

                          {/* Row 1: Headings (72px height with perfect vertical and horizontal flex centering) */}
                          <tr style={{ height: "72px" }}>
                            <td
                              colSpan={2}
                              style={{
                                width: "32.33%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div style={{ height: "72px" }}>&nbsp;</div>
                            </td>
                            <td
                              style={{
                                width: "16.67%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "72px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transform: "translateY(-2.5px)",
                                    fontWeight: 700,
                                    fontSize: "14px",
                                    lineHeight: 1.25,
                                    textAlign: "center",
                                  }}
                                >
                                  <span>Needs</span>
                                  <span>Improvement</span>
                                </div>
                              </div>
                            </td>
                            <td
                              style={{
                                width: "15.09%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "72px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                  textAlign: "center",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  Developing
                                </span>
                              </div>
                            </td>
                            <td
                              style={{
                                width: "13.07%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "72px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                  textAlign: "center",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  Sufficient
                                </span>
                              </div>
                            </td>
                            <td
                              style={{
                                width: "12.64%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "72px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transform: "translateY(-2.5px)",
                                    fontWeight: 700,
                                    fontSize: "14px",
                                    lineHeight: 1.25,
                                    textAlign: "center",
                                  }}
                                >
                                  <span>Above</span>
                                  <span>Average</span>
                                </div>
                              </div>
                            </td>
                            <td
                              style={{
                                width: "10.20%",
                                border: "1px solid #000000",
                                height: "72px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "72px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transform: "translateY(-2.5px)",
                                    fontWeight: 700,
                                    fontSize: "14px",
                                    lineHeight: 1.25,
                                    textAlign: "center",
                                  }}
                                >
                                  <span>Total</span>
                                  <span>Mark</span>
                                </div>
                              </div>
                            </td>
                          </tr>

                          {/* Row 2: Percentages (36px height with perfect flex centering) */}
                          <tr style={{ height: "36px" }}>
                            <td
                              colSpan={2}
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                  textAlign: "center",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  Allocate mark &amp; Percentage
                                </span>
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>25%</span>
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>50%</span>
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>75%</span>
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>100%</span>
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "36px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: "36px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>{rubricTotal}</span>
                              </div>
                            </td>
                          </tr>

                          {/* Criteria Rows (42px height with perfect flex alignment and spacing) */}
                          {rubricCriteria.map((crit, idx) => (
                            <tr key={crit.id || idx} style={{ height: "42px" }}>
                              <td
                                style={{
                                  width: "26.44%",
                                  border: "1px solid #000000",
                                  height: "42px",
                                  padding: 0,
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    height: "42px",
                                    paddingLeft: "8px",
                                    paddingRight: "4px",
                                    fontWeight: 700,
                                    fontSize: "13.5px",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                    {crit.label}
                                  </span>
                                </div>
                              </td>
                              <td
                                style={{
                                  width: "5.89%",
                                  border: "1px solid #000000",
                                  height: "42px",
                                  padding: 0,
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    height: "42px",
                                    fontWeight: 700,
                                    fontSize: "14.5px",
                                  }}
                                >
                                  <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                    {crit.maxMark}
                                  </span>
                                </div>
                              </td>
                              <td style={{ border: "1px solid #000000", height: "42px", padding: 0 }}>
                                <div style={{ height: "42px" }}>&nbsp;</div>
                              </td>
                              <td style={{ border: "1px solid #000000", height: "42px", padding: 0 }}>
                                <div style={{ height: "42px" }}>&nbsp;</div>
                              </td>
                              <td style={{ border: "1px solid #000000", height: "42px", padding: 0 }}>
                                <div style={{ height: "42px" }}>&nbsp;</div>
                              </td>
                              <td style={{ border: "1px solid #000000", height: "42px", padding: 0 }}>
                                <div style={{ height: "42px" }}>&nbsp;</div>
                              </td>
                              <td style={{ border: "1px solid #000000", height: "42px", padding: 0 }}>
                                <div style={{ height: "42px" }}>&nbsp;</div>
                              </td>
                            </tr>
                          ))}

                          {/* Total Obtained Mark (38px height with flex right alignment) */}
                          <tr style={{ height: "38px" }}>
                            <td
                              colSpan={6}
                              style={{
                                border: "1px solid #000000",
                                height: "38px",
                                padding: 0,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "flex-end",
                                  height: "38px",
                                  paddingRight: "10px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  Total obtained mark:
                                </span>
                              </div>
                            </td>
                            <td style={{ border: "1px solid #000000", height: "38px", padding: 0 }}>
                              <div style={{ height: "38px" }}>&nbsp;</div>
                            </td>
                          </tr>

                          {/* Comments (130px height with top-left alignment matching Word) */}
                          <tr style={{ height: "130px" }}>
                            <td
                              style={{
                                border: "1px solid #000000",
                                height: "130px",
                                padding: 0,
                                verticalAlign: "top",
                              }}
                            >
                              <div
                                style={{
                                  paddingLeft: "8px",
                                  paddingTop: "10px",
                                  fontWeight: 700,
                                  fontSize: "14.5px",
                                }}
                              >
                                <span style={{ display: "inline-block", transform: "translateY(-2.5px)" }}>
                                  Comments:
                                </span>
                              </div>
                            </td>
                            <td
                              colSpan={6}
                              style={{
                                border: "1px solid #000000",
                                height: "130px",
                                padding: 0,
                              }}
                            >
                              <div style={{ height: "130px" }}>&nbsp;</div>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    )}

                    {/* Details Section Below Table (Exact 1:1 docx typography & spacing) */}
                    <div
                      style={{
                        marginTop: "26px",
                        fontFamily: "'Times New Roman', Times, serif",
                        color: "#000000",
                        fontSize: "16px",
                        lineHeight: 1.25,
                      }}
                    >
                      {/* Semester */}
                      <div style={{ marginBottom: "13px", fontSize: "22px", fontWeight: 700 }}>
                        Semester: {semester === "__custom__" ? customSemester : semester}
                      </div>

                      {/* Single vs Group Student info */}
                      {!isGroupAssignment ? (
                        <>
                          <div style={{ marginBottom: "12px" }}>
                            <b>Student Name:</b> {studentName}
                          </div>

                          <div style={{ marginBottom: "12px" }}>
                            <b>Student ID:</b> {studentId}
                          </div>

                          <div style={{ display: "flex", marginBottom: "12px" }}>
                            <div style={{ width: "48%" }}>
                              <b>Batch:</b> {batch}
                            </div>
                            <div style={{ width: "52%" }}>
                              <b>Section:</b> {section}
                            </div>
                          </div>
                        </>
                      ) : (
                        <table
                          style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            marginBottom: "12px",
                            fontSize: "13px",
                          }}
                        >
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  border: "1px solid #000000",
                                  padding: "6px 8px",
                                  fontWeight: 700,
                                  width: "55%",
                                  verticalAlign: "middle",
                                }}
                              >
                                Student Name
                              </td>
                              <td
                                style={{
                                  border: "1px solid #000000",
                                  padding: "6px 8px",
                                  fontWeight: 700,
                                  verticalAlign: "middle",
                                }}
                              >
                                Student ID
                              </td>
                            </tr>
                            {groupMembers
                              .filter((m) => m.name.trim() || m.id.trim())
                              .map((m, idx) => (
                                <tr key={idx}>
                                  <td style={{ border: "1px solid #000000", padding: "6px 8px", height: "26px", verticalAlign: "middle" }}>
                                    {m.name}
                                  </td>
                                  <td style={{ border: "1px solid #000000", padding: "6px 8px", verticalAlign: "middle" }}>
                                    {m.id}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      )}

                      {/* Course Code & Name */}
                      <div style={{ display: "flex", marginBottom: "12px" }}>
                        <div style={{ width: "48%" }}>
                          <b>Course Code:</b> {courseCode}
                        </div>
                        <div style={{ width: "52%" }}>
                          <b>Course Name:</b> {courseName}
                        </div>
                      </div>

                      {/* Course Teacher Name */}
                      <div style={{ marginBottom: "12px" }}>
                        <b>Course Teacher Name:</b> {teacherName}
                      </div>

                      {/* Designation */}
                      <div style={{ marginBottom: "12px" }}>
                        <b>Designation:</b> {teacherDesignation}
                      </div>

                      {/* Submission Date */}
                      <div>
                        <b>Submission Date:</b>{" "}
                        {submissionDate || "……. /……/……."}
                      </div>
                    </div>
                  </div>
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
