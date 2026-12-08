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
import { DocxEditorPanel } from "./components/DocxEditorPanel";
import {
  DEFAULT_DOC_MARGINS,
  exportHtmlToDocx,
  parseDocxToHtml,
  renderHtmlToPdfBytes,
  type DocPageMargins,
} from "./components/docx-utils";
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

const COVERPAGE_STORAGE_KEY = "diusync_coverpage_form_v1";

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
  file?: File;
  name: string;
  sizeStr: string;
  pageCount: number;
  bytes: Uint8Array;
  kind: "pdf" | "docx";
  htmlContent?: string;
  margins?: DocPageMargins;
  originalMargins?: DocPageMargins;
  defaultFontFamily?: string;
  defaultFontSizePt?: number;
  dirty?: boolean;
}

function formatByteSize(byteLength: number): string {
  return byteLength / 1024 < 1000
    ? `${Math.max(0.1, byteLength / 1024).toFixed(1)} KB`
    : `${(byteLength / (1024 * 1024)).toFixed(1)} MB`;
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

  // Attached PDFs & Editable Docs (.docx) for Live Merging & Preview
  const [attachedPdfs, setAttachedPdfs] = useState<AttachedPdfState[]>([]);
  const [activePreviewPdfId, setActivePreviewPdfId] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<"cover" | "attached" | "edit-doc" | "merged">("cover");
  const [syncingDoc, setSyncingDoc] = useState(false);

  const totalAttachedPages = useMemo(() => {
    return attachedPdfs.reduce((sum, p) => sum + p.pageCount, 0);
  }, [attachedPdfs]);

  const editableDocs = useMemo(() => {
    return attachedPdfs.filter((p) => p.kind === "docx");
  }, [attachedPdfs]);

  const activeEditableDoc = useMemo(() => {
    const selected = attachedPdfs.find((p) => p.id === activePreviewPdfId && p.kind === "docx");
    return selected || editableDocs[0] || null;
  }, [attachedPdfs, activePreviewPdfId, editableDocs]);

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
  const [storageLoaded, setStorageLoaded] = useState(false);

  // Restore saved cover page form data from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COVERPAGE_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Record<string, unknown>;
        if (typeof saved.selectedTemplateId === "string") setSelectedTemplateId(saved.selectedTemplateId);
        if (typeof saved.reportTitle === "string") setReportTitle(saved.reportTitle);
        if (typeof saved.semester === "string") setSemester(saved.semester);
        if (typeof saved.customSemester === "string") setCustomSemester(saved.customSemester);
        if (typeof saved.selectedDeptKey === "string") setSelectedDeptKey(saved.selectedDeptKey);
        if (typeof saved.courseCode === "string") setCourseCode(saved.courseCode);
        if (typeof saved.courseName === "string") setCourseName(saved.courseName);
        if (typeof saved.teacherName === "string") setTeacherName(saved.teacherName);
        if (typeof saved.teacherDesignation === "string") setTeacherDesignation(saved.teacherDesignation);
        if (typeof saved.isGroupAssignment === "boolean") setIsGroupAssignment(saved.isGroupAssignment);
        if (typeof saved.studentName === "string") setStudentName(saved.studentName);
        if (typeof saved.studentId === "string") setStudentId(saved.studentId);
        if (typeof saved.batch === "string") setBatch(saved.batch);
        if (typeof saved.section === "string") setSection(saved.section);
        if (Array.isArray(saved.groupMembers) && saved.groupMembers.length > 0) {
          setGroupMembers(
            saved.groupMembers.map((m: Record<string, unknown>) => ({
              name: typeof m?.name === "string" ? m.name : "",
              id: typeof m?.id === "string" ? m.id : "",
              batch: typeof m?.batch === "string" ? m.batch : "",
              section: typeof m?.section === "string" ? m.section : "",
            }))
          );
        }
        if (typeof saved.submissionDate === "string") setSubmissionDate(saved.submissionDate);
        if (typeof saved.includeRubric === "boolean") setIncludeRubric(saved.includeRubric);
        if (typeof saved.rubricHeader === "string") setRubricHeader(saved.rubricHeader);
        if (Array.isArray(saved.rubricCriteria) && saved.rubricCriteria.length > 0) {
          setRubricCriteria(
            saved.rubricCriteria.map((c: Record<string, unknown>, idx: number) => ({
              id: typeof c?.id === "string" ? c.id : `crit-${idx}`,
              label: typeof c?.label === "string" ? c.label : "",
              maxMark: Number(c?.maxMark) || 0,
            }))
          );
        }
      }
    } catch {
      // Ignore corrupt localStorage data
    } finally {
      setStorageLoaded(true);
    }
  }, []);

  // Automatically persist cover page form data to localStorage
  useEffect(() => {
    if (!storageLoaded) return;
    try {
      const payload = {
        selectedTemplateId,
        reportTitle,
        semester,
        customSemester,
        selectedDeptKey,
        courseCode,
        courseName,
        teacherName,
        teacherDesignation,
        isGroupAssignment,
        studentName,
        studentId,
        batch,
        section,
        groupMembers,
        submissionDate,
        includeRubric,
        rubricHeader,
        rubricCriteria,
      };
      window.localStorage.setItem(COVERPAGE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-browsing write errors
    }
  }, [
    storageLoaded,
    selectedTemplateId,
    reportTitle,
    semester,
    customSemester,
    selectedDeptKey,
    courseCode,
    courseName,
    teacherName,
    teacherDesignation,
    isGroupAssignment,
    studentName,
    studentId,
    batch,
    section,
    groupMembers,
    submissionDate,
    includeRubric,
    rubricHeader,
    rubricCriteria,
  ]);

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
    const hasLegacyDoc = fileArray.some((f) => f.name.toLowerCase().endsWith(".doc"));
    const supportedFiles = fileArray.filter((f) => {
      const lower = f.name.toLowerCase();
      return (
        f.type === "application/pdf" ||
        lower.endsWith(".pdf") ||
        f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        lower.endsWith(".docx")
      );
    });

    if (supportedFiles.length === 0) {
      toast.error(
        hasLegacyDoc
          ? "Legacy binary .doc files are not supported in browser. Please save as .docx or .pdf."
          : "Please upload valid PDF or Word (.docx) files"
      );
      return;
    }

    if (hasLegacyDoc) {
      toast.warning("Skipped legacy .doc file — please save it as .docx or .pdf first.");
    }

    const toastId = toast.loading(
      `Processing ${supportedFiles.length} document${supportedFiles.length > 1 ? "s" : ""}...`
    );

    try {
      const newItems: AttachedPdfState[] = [];
      for (const file of supportedFiles) {
        const lower = file.name.toLowerCase();
        const arrayBuffer = await file.arrayBuffer();

        if (lower.endsWith(".docx")) {
          const parsed = await parseDocxToHtml(arrayBuffer);
          const { bytes, pageCount } = await renderHtmlToPdfBytes(parsed.html, parsed.margins, {
            defaultFontFamily: parsed.defaultFontFamily,
            defaultFontSizePt: parsed.defaultFontSizePt,
          });
          newItems.push({
            id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            file,
            name: file.name,
            sizeStr: formatByteSize(file.size),
            pageCount,
            bytes,
            kind: "docx",
            htmlContent: parsed.html,
            margins: parsed.margins,
            originalMargins: parsed.margins,
            defaultFontFamily: parsed.defaultFontFamily,
            defaultFontSizePt: parsed.defaultFontSizePt,
            dirty: false,
          });
        } else {
          const bytes = new Uint8Array(arrayBuffer);
          const pageCount = await getPdfPageCount(bytes);
          newItems.push({
            id: `pdf-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            file,
            name: file.name,
            sizeStr: formatByteSize(file.size),
            pageCount,
            bytes,
            kind: "pdf",
          });
        }
      }

      setAttachedPdfs((prev) => [...prev, ...newItems]);
      if (newItems.length > 0) {
        const first = newItems[0];
        setActivePreviewPdfId(first.id);
        setPreviewMode(first.kind === "docx" ? "edit-doc" : "attached");
      }

      const addedPages = newItems.reduce((acc, it) => acc + it.pageCount, 0);
      const docxCount = newItems.filter((i) => i.kind === "docx").length;
      toast.success(
        docxCount > 0
          ? `Loaded ${newItems.length} file${newItems.length > 1 ? "s" : ""} (${addedPages} pages). You can edit .docx inline before merging!`
          : `Attached ${newItems.length} PDF${newItems.length > 1 ? "s" : ""} (${addedPages} pages). Ready to preview & merge!`,
        { id: toastId }
      );
    } catch (err) {
      console.error("Error reading uploaded files:", err);
      toast.error(
        "Could not parse the uploaded file(s). Make sure they are valid PDF or .docx documents.",
        { id: toastId }
      );
    }
  };

  const handleCreateBlankDoc = async () => {
    const title = courseName || reportTitle || "Assignment Document";
    const starterHtml = `<h1>${title}</h1><p>Write or paste your assignment content here. When finished, click <strong>Apply &amp; Preview</strong> or <strong>Merged PDF</strong> to attach it behind Page 1 Cover Page.</p>`;
    const toastId = toast.loading("Creating editable Word document...");
    try {
      const { bytes, pageCount } = await renderHtmlToPdfBytes(starterHtml);
      const cleanBase = (courseCode || "Assignment").replace(/[^a-zA-Z0-9_-]/g, "_");
      const newDoc: AttachedPdfState = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        name: `${cleanBase}_Document.docx`,
        sizeStr: formatByteSize(bytes.byteLength),
        pageCount,
        bytes,
        kind: "docx",
        htmlContent: starterHtml,
        margins: { ...DEFAULT_DOC_MARGINS },
        originalMargins: { ...DEFAULT_DOC_MARGINS },
        dirty: false,
      };
      setAttachedPdfs((prev) => [...prev, newDoc]);
      setActivePreviewPdfId(newDoc.id);
      setPreviewMode("edit-doc");
      if (mobilePanel === "edit") setMobilePanel("preview");
      toast.success("Editable document created!", { id: toastId });
    } catch (err) {
      console.error("Failed to create blank document:", err);
      toast.error("Could not create editable document.", { id: toastId });
    }
  };

  const handleDocHtmlChange = (id: string, html: string) => {
    setAttachedPdfs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, htmlContent: html, dirty: true } : item))
    );
  };

  const handleDocMarginsChange = (id: string, nextMargins: DocPageMargins) => {
    setAttachedPdfs((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, margins: nextMargins, dirty: true } : item
      )
    );
  };

  const handleDocRename = (id: string, nextName: string) => {
    setAttachedPdfs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: nextName } : item))
    );
  };

  const syncDirtyDocs = async (): Promise<AttachedPdfState[]> => {
    const hasDirty = attachedPdfs.some((d) => d.kind === "docx" && d.dirty);
    if (!hasDirty) return attachedPdfs;

    setSyncingDoc(true);
    try {
      const updated = await Promise.all(
        attachedPdfs.map(async (item) => {
          if (item.kind !== "docx" || !item.dirty || item.htmlContent == null) return item;
          const { bytes, pageCount } = await renderHtmlToPdfBytes(
            item.htmlContent,
            item.margins ?? DEFAULT_DOC_MARGINS,
            {
              defaultFontFamily: item.defaultFontFamily,
              defaultFontSizePt: item.defaultFontSizePt,
            }
          );
          return {
            ...item,
            bytes,
            pageCount,
            sizeStr: formatByteSize(bytes.byteLength),
            dirty: false,
          };
        })
      );
      setAttachedPdfs(updated);
      return updated;
    } finally {
      setSyncingDoc(false);
    }
  };

  const handleSyncAndPreviewDoc = async (docId: string) => {
    try {
      await syncDirtyDocs();
      setActivePreviewPdfId(docId);
      setPreviewMode("attached");
      toast.success("Document changes synced to A4 PDF preview!");
    } catch (err) {
      console.error("Failed to render edited document:", err);
      toast.error("Could not render edited document to PDF");
    }
  };

  const handleDownloadEditedDocx = async (docItem: AttachedPdfState) => {
    try {
      await exportHtmlToDocx(
        docItem.htmlContent || "<p></p>",
        docItem.name,
        docItem.margins ?? DEFAULT_DOC_MARGINS
      );
      toast.success("Edited Word (.docx) downloaded!");
    } catch (err) {
      console.error("Failed to download .docx:", err);
      toast.error("Failed to export edited Word (.docx)");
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
        if (previewMode === "edit-doc" && next[0].kind !== "docx") {
          setPreviewMode("attached");
        }
      }
      return next;
    });
    toast("Attached document removed");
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
      toast.loading("Generating cover page and merging attached documents...", { id: "merge-pdf" });
      const latestDocs = await syncDirtyDocs();
      const totalPagesAfterSync = latestDocs.reduce((sum, p) => sum + p.pageCount, 0);
      const coverPdfBytes = await generateCoverPdfBytes(paperRef.current);
      const mergedBytes = await mergeCoverWithPdf({
        coverPdfBytes,
        attachedPdfBytesList: latestDocs.map((p) => p.bytes),
        watermarkText: "",
      });
      const cleanName = (courseCode || reportTitle).replace(/[^a-zA-Z0-9_-]/g, "_");
      downloadPdfBytes(mergedBytes, `${cleanName}_Merged_Assignment.pdf`);
      toast.success(
        `Merged ${latestDocs.length} document${latestDocs.length > 1 ? "s" : ""} (${totalPagesAfterSync + 1} pages total) successfully!`,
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
      try {
        window.localStorage.removeItem(COVERPAGE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      handleSelectTemplate("theory-assignment");
      setSemester(getCurrentSemester());
      setCustomSemester("");
      setSelectedDeptKey("swe");
      setCourseCode("");
      setCourseName("");
      setTeacherName("");
      setTeacherDesignation("");
      setStudentName("");
      setStudentId("");
      setBatch("");
      setSection("");
      setIsGroupAssignment(false);
      setGroupMembers([
        { name: "", id: "", batch: "", section: "" },
        { name: "", id: "", batch: "", section: "" },
      ]);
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

            {/* Card 2: Attach Assignment PDF or Word (.docx) */}
            <div className="cp-c">
              <div className="cp-ch">
                <span className="ic">
                  <Layers className="i" />
                </span>
                <h2>Attach PDF or Word docs</h2>
                <span className="cp-bd r">PDF &amp; DOCX editor</span>
              </div>
              <p className="cp-hn">
                Upload PDF or Word (.docx) files to merge behind your cover page — edit .docx documents inline before merging.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                id="fi"
                multiple
                accept="application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                hidden
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }
                }}
              />

              {attachedPdfs.length === 0 ? (
                <div className="flex flex-col gap-2.5">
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
                    <b>Click or drag PDF or Word (.docx) here</b>
                    <small>Supports PDF &amp; .docx files — edit Word docs inline &amp; merge with Cover Page</small>
                  </div>
                  <button
                    type="button"
                    className="w-full py-2.5 px-3 border border-dashed border-[var(--bd)] hover:border-[var(--fg)] rounded-xl text-xs font-semibold text-[var(--mut)] hover:text-[var(--fg)] bg-[var(--card)]/50 hover:bg-[var(--card)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                    onClick={handleCreateBlankDoc}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                    <span>Create blank editable document (.docx)</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {attachedPdfs.map((pdf, idx) => {
                    const isActive = activePreviewPdfId === pdf.id || (!activePreviewPdfId && idx === 0);
                    const isDocx = pdf.kind === "docx";
                    return (
                      <div
                        key={pdf.id}
                        className={`flex flex-col gap-2 p-2.5 rounded-2xl border transition-all min-w-0 ${
                          isActive && (previewMode === "attached" || previewMode === "edit-doc")
                            ? "bg-[var(--sub)] border-[var(--fg)] shadow-xs"
                            : "bg-[var(--card)] border-[var(--bd)] text-[var(--fg)] hover:border-[var(--mut)]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-[var(--fg)]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold truncate text-[var(--fg)]" title={pdf.name}>
                                {pdf.name}
                              </span>
                              {isDocx && (
                                <span className="px-1.5 py-0.5 rounded-md bg-[var(--pri)] text-[var(--onpri)] font-mono text-[9.5px] font-extrabold shrink-0">
                                  {pdf.dirty ? "EDITED" : "DOCX"}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--mut)]">
                              {pdf.sizeStr} · {pdf.pageCount} {pdf.pageCount === 1 ? "page" : "pages"}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--mut)] hover:text-red-500 hover:bg-red-500/10 transition-all cursor-pointer shrink-0"
                            aria-label={`Remove ${pdf.name}`}
                            onClick={() => handleRemovePdf(pdf.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isDocx && (
                            <button
                              type="button"
                              className={`flex-1 h-8 px-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                                isActive && previewMode === "edit-doc"
                                  ? "bg-[var(--pri)] text-[var(--onpri)] border-[var(--pri)]"
                                  : "bg-[var(--sub)] hover:bg-[var(--card)] border-[var(--bd)] text-[var(--fg)]"
                              }`}
                              onClick={() => {
                                setActivePreviewPdfId(pdf.id);
                                setPreviewMode("edit-doc");
                                if (mobilePanel === "edit") setMobilePanel("preview");
                              }}
                              title={`Edit ${pdf.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit Doc
                            </button>
                          )}

                          <button
                            type="button"
                            className={`flex-1 h-8 px-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                              isActive && previewMode === "attached"
                                ? "bg-[var(--pri)] text-[var(--onpri)] border-[var(--pri)]"
                                : "bg-[var(--sub)] hover:bg-[var(--card)] border-[var(--bd)] text-[var(--fg)]"
                            }`}
                            onClick={async () => {
                              if (pdf.kind === "docx" && pdf.dirty) {
                                await syncDirtyDocs();
                              }
                              setActivePreviewPdfId(pdf.id);
                              setPreviewMode("attached");
                              if (mobilePanel === "edit") setMobilePanel("preview");
                            }}
                            title={`Preview ${pdf.name}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      className="w-full py-2.5 px-3 border border-dashed border-[var(--bd)] hover:border-[var(--fg)] rounded-xl text-xs font-bold text-[var(--mut)] hover:text-[var(--fg)] bg-[var(--card)] hover:bg-[var(--sub)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Plus className="w-4 h-4 text-[var(--fg)]" />
                      <span>Upload PDF / .docx</span>
                    </button>
                    <button
                      type="button"
                      className="w-full py-2.5 px-3 border border-dashed border-[var(--bd)] hover:border-[var(--fg)] rounded-xl text-xs font-bold text-[var(--mut)] hover:text-[var(--fg)] bg-[var(--card)] hover:bg-[var(--sub)] flex items-center justify-center gap-2 transition-all cursor-pointer"
                      onClick={handleCreateBlankDoc}
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[var(--fg)]" />
                      <span>New editable doc</span>
                    </button>
                  </div>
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
                  suppressHydrationWarning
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

            {/* View Switcher if Attached Documents are present */}
            {attachedPdfs.length > 0 && (
              <div className="cp-sg my-3">
                <button
                  type="button"
                  aria-pressed={previewMode === "cover"}
                  onClick={() => setPreviewMode("cover")}
                >
                  Cover Page (P.1)
                </button>
                <button
                  type="button"
                  aria-pressed={previewMode === "attached"}
                  onClick={async () => {
                    if (attachedPdfs.some((d) => d.kind === "docx" && d.dirty)) {
                      try {
                        await syncDirtyDocs();
                      } catch (err) {
                        console.error(err);
                      }
                    }
                    setPreviewMode("attached");
                  }}
                >
                  Attached ({totalAttachedPages}p)
                </button>
                {editableDocs.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={previewMode === "edit-doc"}
                    onClick={() => {
                      if (!activeEditableDoc && editableDocs[0]) {
                        setActivePreviewPdfId(editableDocs[0].id);
                      } else if (activeEditableDoc) {
                        setActivePreviewPdfId(activeEditableDoc.id);
                      }
                      setPreviewMode("edit-doc");
                    }}
                  >
                    Edit Docs{activeEditableDoc?.dirty ? " •" : ""}
                  </button>
                )}
              </div>
            )}

            {/* Paper Sheet Viewport with Scaling, Attached PDF live viewer & Inline Docx Editor */}
            <div className="cp-pw">
              {attachedPdfs.length > 0 && previewMode === "edit-doc" && activeEditableDoc && (
                <div className="w-full flex flex-col gap-2.5" style={{ maxWidth: "860px" }}>
                  {editableDocs.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 px-1">
                      {editableDocs.map((docItem) => (
                        <button
                          key={docItem.id}
                          type="button"
                          onClick={() => setActivePreviewPdfId(docItem.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            activeEditableDoc.id === docItem.id
                              ? "bg-[var(--pri)] text-[var(--onpri)] border-[var(--pri)]"
                              : "bg-[var(--card)] text-[var(--fg)] border-[var(--bd)] hover:border-[var(--mut)]"
                          }`}
                        >
                          {docItem.name}
                          {docItem.dirty ? " •" : ""}
                        </button>
                      ))}
                    </div>
                  )}
                  <DocxEditorPanel
                    docId={activeEditableDoc.id}
                    fileName={activeEditableDoc.name}
                    html={activeEditableDoc.htmlContent || "<p></p>"}
                    margins={activeEditableDoc.margins ?? DEFAULT_DOC_MARGINS}
                    originalMargins={activeEditableDoc.originalMargins}
                    defaultFontFamily={activeEditableDoc.defaultFontFamily}
                    defaultFontSizePt={activeEditableDoc.defaultFontSizePt}
                    isDirty={Boolean(activeEditableDoc.dirty)}
                    isSyncing={syncingDoc}
                    onChangeHtml={(html) => handleDocHtmlChange(activeEditableDoc.id, html)}
                    onChangeMargins={(margins) => handleDocMarginsChange(activeEditableDoc.id, margins)}
                    onRename={(name) => handleDocRename(activeEditableDoc.id, name)}
                    onSyncAndPreview={() => handleSyncAndPreviewDoc(activeEditableDoc.id)}
                    onDownloadDocx={() => handleDownloadEditedDocx(activeEditableDoc)}
                  />
                </div>
              )}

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
                    isMerging={busyExport === "merged" || syncingDoc}
                  />
                </div>
              )}

              <div
                ref={containerRef}
                className="cp-wr"
                id="wr"
                style={
                  attachedPdfs.length > 0 &&
                  (previewMode === "attached" || previewMode === "edit-doc")
                    ? {
                        position: "fixed",
                        left: -99999,
                        top: 0,
                        height: `${1123 * scale}px`,
                        opacity: 0,
                        pointerEvents: "none",
                        zIndex: -1,
                      }
                    : {
                        height: `${1123 * scale}px`,
                        position: "relative",
                        opacity: 1,
                        pointerEvents: "auto",
                      }
                }
              >
                {/* 1. Cover Page Sheet */}
                <article
                  id="pp"
                  ref={paperRef}
                  className="cp-pp"
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: "0 0",
                    ["--u" as any]: "1.613821138211382px",
                  }}
                >
                  {/* Daffodil International University Official Logo */}
                  <img
                    className="logo"
                    alt="Daffodil International University"
                    src="/diu_official_logo.png"
                  />

                  {/* Document Title (Exact replica of theory-assignment-report.html with inline edit) */}
                  <h1 className="cp-doc-title">
                    <input
                      type="text"
                      className="cp-sheet-input-title"
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      placeholder="Theory Assignment Report"
                      aria-label="Report Title"
                    />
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
                          <td colSpan={2} style={{ width: "calc((112 + 24) * var(--u))" }}></td>
                          <td className="l" style={{ width: "calc(71 * var(--u))", paddingLeft: "calc(9 * var(--u))" }}>
                            Needs<br />Improvement
                          </td>
                          <td className="c" style={{ width: "calc(63 * var(--u))" }}>Developing</td>
                          <td className="c" style={{ width: "calc(54 * var(--u))" }}>Sufficient</td>
                          <td className="l" style={{ width: "calc(53 * var(--u))", paddingLeft: "calc(8 * var(--u))" }}>
                            Above<br />Average
                          </td>
                          <td className="c t" style={{ width: "calc(44 * var(--u))" }}>
                            Total<br />Mark
                          </td>
                        </tr>
                        <tr style={{ height: "calc(15 * var(--u))" }}>
                          <td colSpan={2} className="c" style={{ width: "calc((112 + 24) * var(--u))" }}>
                            Allocate mark &amp; Percentage
                          </td>
                          <td className="c" style={{ width: "calc(71 * var(--u))" }}>25%</td>
                          <td className="c" style={{ width: "calc(63 * var(--u))" }}>50%</td>
                          <td className="c" style={{ width: "calc(54 * var(--u))" }}>75%</td>
                          <td className="c" style={{ width: "calc(53 * var(--u))" }}>100%</td>
                          <td className="c" style={{ width: "calc(44 * var(--u))" }}>{rubricTotal || 5}</td>
                        </tr>
                        <tr style={{ height: "calc(15 * var(--u))" }}>
                          <td className="l" style={{ width: "calc(112 * var(--u))" }}>{rubricCriteria[0]?.label || "Level of Content"}</td>
                          <td className="c" style={{ width: "calc(24 * var(--u))" }}>{rubricCriteria[0]?.maxMark ?? 1}</td>
                          <td style={{ width: "calc(71 * var(--u))" }}></td>
                          <td style={{ width: "calc(63 * var(--u))" }}></td>
                          <td style={{ width: "calc(54 * var(--u))" }}></td>
                          <td style={{ width: "calc(53 * var(--u))" }}></td>
                          <td style={{ width: "calc(44 * var(--u))" }}></td>
                        </tr>
                        <tr style={{ height: "calc(14 * var(--u))" }}>
                          <td className="l" style={{ width: "calc(112 * var(--u))" }}>{rubricCriteria[1]?.label || "Development"}</td>
                          <td className="c" style={{ width: "calc(24 * var(--u))" }}>{rubricCriteria[1]?.maxMark ?? 2}</td>
                          <td style={{ width: "calc(71 * var(--u))" }}></td>
                          <td style={{ width: "calc(63 * var(--u))" }}></td>
                          <td style={{ width: "calc(54 * var(--u))" }}></td>
                          <td style={{ width: "calc(53 * var(--u))" }}></td>
                          <td style={{ width: "calc(44 * var(--u))" }}></td>
                        </tr>
                        <tr style={{ height: "calc(14 * var(--u))" }}>
                          <td className="l" style={{ width: "calc(112 * var(--u))" }}>{rubricCriteria[2]?.label || "Spelling & Grammar"}</td>
                          <td className="c" style={{ width: "calc(24 * var(--u))" }}>{rubricCriteria[2]?.maxMark ?? 1}</td>
                          <td style={{ width: "calc(71 * var(--u))" }}></td>
                          <td style={{ width: "calc(63 * var(--u))" }}></td>
                          <td style={{ width: "calc(54 * var(--u))" }}></td>
                          <td style={{ width: "calc(53 * var(--u))" }}></td>
                          <td style={{ width: "calc(44 * var(--u))" }}></td>
                        </tr>
                        <tr style={{ height: "calc(36 * var(--u))" }}>
                          <td className="l" style={{ width: "calc(112 * var(--u))" }}>{rubricCriteria[3]?.label || "Organisation and Formatting"}</td>
                          <td className="c" style={{ width: "calc(24 * var(--u))" }}>{rubricCriteria[3]?.maxMark ?? 1}</td>
                          <td style={{ width: "calc(71 * var(--u))" }}></td>
                          <td style={{ width: "calc(63 * var(--u))" }}></td>
                          <td style={{ width: "calc(54 * var(--u))" }}></td>
                          <td style={{ width: "calc(53 * var(--u))" }}></td>
                          <td style={{ width: "calc(44 * var(--u))" }}></td>
                        </tr>
                        <tr style={{ height: "calc(17 * var(--u))" }}>
                          <td colSpan={6} className="r" style={{ width: "calc((112 + 24 + 71 + 63 + 54 + 53) * var(--u))" }}>Total obtained mark</td>
                          <td style={{ width: "calc(44 * var(--u))" }}></td>
                        </tr>
                        <tr style={{ height: "calc(74 * var(--u))" }}>
                          <td className="l" style={{ width: "calc(112 * var(--u))" }}>Comments</td>
                          <td colSpan={6} style={{ width: "calc((24 + 71 + 63 + 54 + 53 + 44) * var(--u))" }}></td>
                        </tr>
                      </tbody>
                    </table>
                  )}

                  {/* Metadata Fields (Exact coordinates from theory-assignment-report.html with interactive inline editing) */}
                  <label className="sem">
                    <span className="cp-sem-lbl">Semester:</span>
                    <input
                      type="text"
                      className="cp-sheet-input"
                      style={{ width: "calc(200 * var(--u))" }}
                      value={semester === "__custom__" ? customSemester : (semester || "Summer 2026")}
                      onChange={(e) => {
                        setSemester("__custom__");
                        setCustomSemester(e.target.value);
                      }}
                      placeholder="Summer 2026"
                      aria-label="Semester"
                    />
                  </label>

                  {!isGroupAssignment ? (
                    <>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(428 * var(--u))" }}>
                        <span className="cp-ln-lbl">Student Name:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(325 * var(--u))" }}
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder=""
                          aria-label="Student Name"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(446 * var(--u))" }}>
                        <span className="cp-ln-lbl">Student ID:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(345 * var(--u))" }}
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder=""
                          aria-label="Student ID"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(469 * var(--u))" }}>
                        <span className="cp-ln-lbl">Batch:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(95 * var(--u))" }}
                          value={batch}
                          onChange={(e) => setBatch(e.target.value)}
                          placeholder=""
                          aria-label="Batch"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(202 * var(--u))", top: "calc(469 * var(--u))" }}>
                        <span className="cp-ln-lbl">Section:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(210 * var(--u))" }}
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          placeholder=""
                          aria-label="Section"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(488 * var(--u))" }}>
                        <span className="cp-ln-lbl">Course Code:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(65 * var(--u))" }}
                          value={courseCode}
                          onChange={(e) => setCourseCode(e.target.value)}
                          placeholder=""
                          aria-label="Course Code"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(202 * var(--u))", top: "calc(488 * var(--u))" }}>
                        <span className="cp-ln-lbl">Course Name:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(180 * var(--u))" }}
                          value={courseName}
                          onChange={(e) => setCourseName(e.target.value)}
                          placeholder=""
                          aria-label="Course Name"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(510 * var(--u))" }}>
                        <span className="cp-ln-lbl">Course Teacher Name:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(265 * var(--u))" }}
                          value={teacherName}
                          onChange={(e) => setTeacherName(e.target.value)}
                          placeholder=""
                          aria-label="Course Teacher Name"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(530 * var(--u))" }}>
                        <span className="cp-ln-lbl">Designation:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(325 * var(--u))" }}
                          value={teacherDesignation}
                          onChange={(e) => setTeacherDesignation(e.target.value)}
                          placeholder=""
                          aria-label="Designation"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: "calc(550 * var(--u))" }}>
                        <span className="cp-ln-lbl">Submission Date:</span>
                        <input
                          type="text"
                          className="cp-sheet-input cp-sheet-input-date"
                          style={{ width: "calc(295 * var(--u))" }}
                          value={submissionDate}
                          onChange={(e) => setSubmissionDate(e.target.value)}
                          placeholder="……. /……/……. "
                          aria-label="Submission Date"
                          suppressHydrationWarning
                        />
                      </label>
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
                          {groupMembers.map((m, idx) => (
                            <tr key={idx} style={{ height: "calc(16 * var(--u))" }}>
                              <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0" }}>
                                <input
                                  type="text"
                                  className="cp-sheet-input"
                                  style={{ width: "100%", height: "100%", margin: 0, padding: "0 calc(4 * var(--u))" }}
                                  value={m.name}
                                  onChange={(e) => {
                                    const updated = [...groupMembers];
                                    updated[idx].name = e.target.value;
                                    setGroupMembers(updated);
                                  }}
                                  placeholder={`Student ${idx + 1}`}
                                />
                              </td>
                              <td style={{ border: "calc(1 * var(--u)) solid #000", padding: "0" }}>
                                <input
                                  type="text"
                                  className="cp-sheet-input"
                                  style={{ width: "100%", height: "100%", margin: 0, padding: "0 calc(4 * var(--u))" }}
                                  value={m.id}
                                  onChange={(e) => {
                                    const updated = [...groupMembers];
                                    updated[idx].id = e.target.value;
                                    setGroupMembers(updated);
                                  }}
                                  placeholder="ID"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${432 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Batch:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(95 * var(--u))" }}
                          value={batch}
                          onChange={(e) => setBatch(e.target.value)}
                          placeholder=""
                          aria-label="Batch"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(202 * var(--u))", top: `calc(${432 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Section:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(210 * var(--u))" }}
                          value={section}
                          onChange={(e) => setSection(e.target.value)}
                          placeholder=""
                          aria-label="Section"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${452 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Course Code:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(65 * var(--u))" }}
                          value={courseCode}
                          onChange={(e) => setCourseCode(e.target.value)}
                          placeholder=""
                          aria-label="Course Code"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(202 * var(--u))", top: `calc(${452 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Course Name:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(180 * var(--u))" }}
                          value={courseName}
                          onChange={(e) => setCourseName(e.target.value)}
                          placeholder=""
                          aria-label="Course Name"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${474 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Course Teacher Name:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(265 * var(--u))" }}
                          value={teacherName}
                          onChange={(e) => setTeacherName(e.target.value)}
                          placeholder=""
                          aria-label="Course Teacher Name"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${494 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Designation:</span>
                        <input
                          type="text"
                          className="cp-sheet-input"
                          style={{ width: "calc(325 * var(--u))" }}
                          value={teacherDesignation}
                          onChange={(e) => setTeacherDesignation(e.target.value)}
                          placeholder=""
                          aria-label="Designation"
                        />
                      </label>
                      <label className="ln" style={{ left: "calc(57 * var(--u))", top: `calc(${514 + Math.max(groupMembers.length + 1, 2) * 16} * var(--u))` }}>
                        <span className="cp-ln-lbl">Submission Date:</span>
                        <input
                          type="text"
                          className="cp-sheet-input cp-sheet-input-date"
                          style={{ width: "calc(295 * var(--u))" }}
                          value={submissionDate}
                          onChange={(e) => setSubmissionDate(e.target.value)}
                          placeholder="……. /……/……. "
                          aria-label="Submission Date"
                          suppressHydrationWarning
                        />
                      </label>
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
