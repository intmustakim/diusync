"use client";

import { useState, useMemo, useRef } from "react";
import Image from "next/image";
import {
  FileText,
  Download,
  Printer,
  Sparkles,
  Users,
  User,
  BookOpen,
  Calendar,
  GraduationCap,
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
} from "lucide-react";
import { toast } from "sonner";
import { SiteFooter } from "@/components/SiteFooter";
import coverPresets from "@/data/coverpage-presets.json";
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
  "Project Report",
  "Assignment",
  "Term Paper",
  "Case Study",
];

function getCurrentSemester(): string {
  const now = new Date();
  const m = now.getMonth();
  const y = now.getFullYear();
  if (m <= 3) return `Spring ${y}`;
  if (m <= 7) return `Summer ${y}`;
  return `Fall ${y}`;
}

function getFormattedDate(): string {
  const d = new Date();
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return `${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
}

export default function CoverPageStudio() {
  const paperRef = useRef<HTMLDivElement>(null);

  // Form State
  const [reportTitle, setReportTitle] = useState("Theory Assignment Report");
  const [assignmentNo, setAssignmentNo] = useState("");
  const [assignmentTopic, setAssignmentTopic] = useState("");
  const [semester, setSemester] = useState(getCurrentSemester());

  // Student State
  const [isGroupAssignment, setIsGroupAssignment] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([
    { name: "", id: "", batch: "", section: "" },
    { name: "", id: "", batch: "", section: "" },
  ]);

  // Course & Teacher State
  const [selectedDeptKey, setSelectedDeptKey] = useState("swe");
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [teacherDesignation, setTeacherDesignation] = useState("");
  const [submissionDate, setSubmissionDate] = useState(getFormattedDate());
  const [includeRubric, setIncludeRubric] = useState(true);

  // UI State
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [busyExport, setBusyExport] = useState<string | null>(null);
  const [teacherDropdownOpen, setTeacherDropdownOpen] = useState(false);

  // Departments List
  const departments = coverPresets.departments || [];
  const currentDept = useMemo(() => {
    return departments.find((d) => d.key === selectedDeptKey) || departments[0];
  }, [departments, selectedDeptKey]);

  // Faculty list for selected department
  const facultyList = useMemo(() => {
    const facData = (coverPresets.faculty as Record<string, { faculty: Array<{ name: string; designation: string }> }>)[selectedDeptKey];
    return facData?.faculty || [];
  }, [selectedDeptKey]);

  // Filtered teachers autocomplete
  const filteredTeachers = useMemo(() => {
    if (!teacherName.trim()) return facultyList.slice(0, 8);
    const q = teacherName.toLowerCase();
    return facultyList
      .filter((f) => f.name.toLowerCase().includes(q) || f.designation.toLowerCase().includes(q))
      .slice(0, 10);
  }, [facultyList, teacherName]);

  // Sample data loader
  const loadSampleData = () => {
    setReportTitle("Theory Assignment Report");
    setAssignmentNo("01");
    setAssignmentTopic("Binary Search Tree and Graph Traversal");
    setSemester(getCurrentSemester());
    setIsGroupAssignment(false);
    setStudentName("Mustakim Nur Salin");
    setStudentId("232-35-588");
    setBatch("60");
    setSection("A");
    setSelectedDeptKey("swe");
    setCourseCode("SWE212");
    setCourseName("Data Structures & Algorithms");
    setTeacherName("Dr. Imran Mahmud");
    setTeacherDesignation("Professor & Head");
    setSubmissionDate(getFormattedDate());
    setIncludeRubric(true);
    toast.success("Loaded sample cover page details!");
  };

  const clearForm = () => {
    setReportTitle("Theory Assignment Report");
    setAssignmentNo("");
    setAssignmentTopic("");
    setStudentName("");
    setStudentId("");
    setBatch("");
    setSection("");
    setCourseCode("");
    setCourseName("");
    setTeacherName("");
    setTeacherDesignation("");
    setGroupMembers([
      { name: "", id: "", batch: "", section: "" },
      { name: "", id: "", batch: "", section: "" },
    ]);
    toast.info("Cleared all fields");
  };

  // Group member helpers
  const addGroupMember = () => {
    if (groupMembers.length >= 6) {
      toast.error("Maximum 6 members allowed in group assignment");
      return;
    }
    setGroupMembers([...groupMembers, { name: "", id: "", batch: "", section: "" }]);
  };

  const removeGroupMember = (index: number) => {
    if (groupMembers.length <= 1) {
      toast.error("At least 1 member is required");
      return;
    }
    setGroupMembers(groupMembers.filter((_, i) => i !== index));
  };

  const updateGroupMember = (index: number, field: keyof GroupMember, val: string) => {
    const updated = [...groupMembers];
    updated[index][field] = val;
    setGroupMembers(updated);
  };

  // Export Data payload
  const coverPagePayload: CoverPageData = {
    reportTitle,
    assignmentNo,
    assignmentTopic,
    semester,
    isGroupAssignment,
    studentName,
    studentId,
    batch,
    section,
    groupMembers,
    departmentName: currentDept?.name || "Department of Software Engineering",
    courseCode,
    courseName,
    teacherName,
    teacherDesignation,
    submissionDate,
    includeRubric,
  };

  // Export Handlers
  const handleExportPdf = async () => {
    if (!paperRef.current) return;
    setBusyExport("pdf");
    try {
      const filename = `DIU_CoverPage_${(courseCode || "Assignment").replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
      await exportToPdf(paperRef.current, filename);
      toast.success("PDF cover page downloaded successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Could not generate PDF. Please try again or use Print.");
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportWord = async () => {
    setBusyExport("docx");
    try {
      await exportToWord(coverPagePayload);
      toast.success("Word (.docx) document downloaded successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Could not generate Word document. Please try again.");
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportImage = async () => {
    if (!paperRef.current) return;
    setBusyExport("image");
    try {
      const filename = `DIU_CoverPage_${(courseCode || "Assignment").replace(/[^a-zA-Z0-9]/g, "_")}.jpg`;
      await exportToImage(paperRef.current, filename);
      toast.success("JPG Image downloaded successfully!");
    } catch (e) {
      console.error(e);
      toast.error("Could not generate Image. Please try again.");
    } finally {
      setBusyExport(null);
    }
  };

  return (
    <div className="flex-1 w-full flex flex-col items-center">
      <main className="cp-container">
        {/* Header Hero */}
        <div className="cp-hero">
          <span className="cp-hero-eyebrow">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            DIU Academic Studio
          </span>
          <h1>
            DIU <mark>Cover Page</mark> Studio
          </h1>
          <p>
            Generate official, ready-to-print Daffodil International University assignment, lab report,
            and project cover pages. Export to Word (DOCX), PDF, Image, or Print directly.
          </p>
        </div>

        {/* Mobile View Switcher */}
        <div className="cp-mobile-tabs">
          <button
            type="button"
            className={`cp-mobile-tab-btn ${mobileTab === "edit" ? "active" : ""}`}
            onClick={() => setMobileTab("edit")}
          >
            <Edit3 className="w-4 h-4" />
            Edit Details
          </button>
          <button
            type="button"
            className={`cp-mobile-tab-btn ${mobileTab === "preview" ? "active" : ""}`}
            onClick={() => setMobileTab("preview")}
          >
            <Eye className="w-4 h-4" />
            Live Cover Sheet
          </button>
        </div>

        {/* Studio Grid */}
        <div className="cp-grid">
          {/* LEFT: Controls Form */}
          <section className={`cp-form-panel ${mobileTab === "preview" ? "hidden lg:flex" : ""}`}>
            {/* Quick Actions Header */}
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Form Configuration
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadSampleData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--sub)] hover:bg-[var(--bd)] text-[var(--fg)] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={clearForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[var(--sub)] hover:bg-[var(--bd)] text-[var(--mut)] hover:text-red-500 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>

            {/* 1. Document & Semester */}
            <div className="cp-card">
              <div className="cp-card-title">
                <FileText />
                1. Report & Semester
              </div>

              <div className="cp-field">
                <label className="cp-label">Report Title</label>
                <div className="cp-chips">
                  {REPORT_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`cp-chip ${reportTitle === type ? "active" : ""}`}
                      onClick={() => setReportTitle(type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  className="cp-input"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="Or enter custom report title..."
                />
              </div>

              <div className="cp-row-2">
                <div className="cp-field">
                  <label className="cp-label">Assignment No (Optional)</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={assignmentNo}
                    onChange={(e) => setAssignmentNo(e.target.value)}
                    placeholder="e.g. 01"
                  />
                </div>
                <div className="cp-field">
                  <label className="cp-label">Semester</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    placeholder="e.g. Fall 2026"
                  />
                </div>
              </div>

              <div className="cp-field">
                <label className="cp-label">Assignment Topic / Title (Optional)</label>
                <input
                  type="text"
                  className="cp-input"
                  value={assignmentTopic}
                  onChange={(e) => setAssignmentTopic(e.target.value)}
                  placeholder="e.g. Linked List & Queue Implementation"
                />
              </div>

              <div className="mt-3 pt-3 border-t border-[var(--bd)] flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-[var(--fg)] block">Teacher Rubric Table</span>
                  <span className="text-xs text-[var(--mut)]">Include marking evaluation table on the cover</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRubric}
                    onChange={(e) => setIncludeRubric(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-[var(--bd)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--pri)]"></div>
                </label>
              </div>
            </div>

            {/* 2. Student Details */}
            <div className="cp-card">
              <div className="flex items-center justify-between mb-4">
                <div className="cp-card-title mb-0">
                  <User />
                  2. Student Details
                </div>
                <div className="flex items-center gap-1 bg-[var(--sub)] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setIsGroupAssignment(false)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                      !isGroupAssignment ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--mut)]"
                    }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGroupAssignment(true)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                      isGroupAssignment ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--mut)]"
                    }`}
                  >
                    Group
                  </button>
                </div>
              </div>

              {!isGroupAssignment ? (
                <>
                  <div className="cp-field">
                    <label className="cp-label">Student Name</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Mustakim Nur Salin"
                    />
                  </div>
                  <div className="cp-field">
                    <label className="cp-label">Student ID</label>
                    <input
                      type="text"
                      className="cp-input"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g. 232-35-588"
                    />
                  </div>
                  <div className="cp-row-2">
                    <div className="cp-field">
                      <label className="cp-label">Batch</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        placeholder="e.g. 60"
                      />
                    </div>
                    <div className="cp-field">
                      <label className="cp-label">Section</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        placeholder="e.g. A"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="cp-row-2 mb-2">
                    <div className="cp-field mb-0">
                      <label className="cp-label">Batch</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        placeholder="e.g. 60"
                      />
                    </div>
                    <div className="cp-field mb-0">
                      <label className="cp-label">Section</label>
                      <input
                        type="text"
                        className="cp-input"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                        placeholder="e.g. A"
                      />
                    </div>
                  </div>

                  <span className="text-xs font-bold text-[var(--mut)] block uppercase tracking-wider">
                    Group Members ({groupMembers.length}/6)
                  </span>

                  {groupMembers.map((member, idx) => (
                    <div key={idx} className="p-3 bg-[var(--sub)] rounded-xl flex flex-col gap-2 relative">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--fg)]">Member #{idx + 1}</span>
                        {groupMembers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGroupMember(idx)}
                            className="text-xs text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          className="h-10 px-3 bg-[var(--card)] border border-[var(--bd)] rounded-lg text-xs text-[var(--fg)] outline-none"
                          placeholder="Member Name"
                          value={member.name}
                          onChange={(e) => updateGroupMember(idx, "name", e.target.value)}
                        />
                        <input
                          type="text"
                          className="h-10 px-3 bg-[var(--card)] border border-[var(--bd)] rounded-lg text-xs text-[var(--fg)] outline-none"
                          placeholder="Student ID (e.g. 232-35-123)"
                          value={member.id}
                          onChange={(e) => updateGroupMember(idx, "id", e.target.value)}
                        />
                      </div>
                    </div>
                  ))}

                  {groupMembers.length < 6 && (
                    <button
                      type="button"
                      onClick={addGroupMember}
                      className="w-full py-2.5 rounded-xl border border-dashed border-[var(--bd)] text-xs font-bold text-[var(--mut)] hover:text-[var(--fg)] hover:border-[var(--fg)] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Member
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. Course Details */}
            <div className="cp-card">
              <div className="cp-card-title">
                <BookOpen />
                3. Course Details
              </div>

              <div className="cp-field">
                <label className="cp-label">Department</label>
                <select
                  className="cp-select"
                  value={selectedDeptKey}
                  onChange={(e) => setSelectedDeptKey(e.target.value)}
                >
                  {departments.map((dept) => (
                    <option key={dept.key} value={dept.key}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cp-row-2">
                <div className="cp-field">
                  <label className="cp-label">Course Code</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SWE112"
                  />
                </div>
                <div className="cp-field">
                  <label className="cp-label">Submission Date</label>
                  <input
                    type="text"
                    className="cp-input"
                    value={submissionDate}
                    onChange={(e) => setSubmissionDate(e.target.value)}
                    placeholder="e.g. 26 November, 2026"
                  />
                </div>
              </div>

              <div className="cp-field">
                <label className="cp-label">Course Name / Title</label>
                <input
                  type="text"
                  className="cp-input"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="e.g. Structured Programming Lab"
                />
              </div>
            </div>

            {/* 4. Course Teacher */}
            <div className="cp-card">
              <div className="cp-card-title">
                <GraduationCap />
                4. Course Teacher
              </div>

              <div className="cp-field relative">
                <label className="cp-label">Teacher Name (with Auto-Suggestions)</label>
                <input
                  type="text"
                  className="cp-input"
                  value={teacherName}
                  onChange={(e) => {
                    setTeacherName(e.target.value);
                    setTeacherDropdownOpen(true);
                  }}
                  onFocus={() => setTeacherDropdownOpen(true)}
                  placeholder="Search teacher by name..."
                />

                {/* Autocomplete Dropdown */}
                {teacherDropdownOpen && filteredTeachers.length > 0 && (
                  <div className="absolute top-[102%] left-0 right-0 z-30 max-h-56 overflow-y-auto bg-[var(--card)] border border-[var(--bd)] rounded-xl shadow-xl p-1.5 custom-scrollbar">
                    {filteredTeachers.map((t, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-[var(--sub)] flex flex-col gap-0.5"
                        onClick={() => {
                          setTeacherName(t.name);
                          setTeacherDesignation(t.designation);
                          setTeacherDropdownOpen(false);
                        }}
                      >
                        <span className="font-bold text-[var(--fg)]">{t.name}</span>
                        <span className="text-[11px] text-[var(--mut)]">{t.designation}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cp-field">
                <label className="cp-label">Designation</label>
                <input
                  type="text"
                  className="cp-input"
                  value={teacherDesignation}
                  onChange={(e) => setTeacherDesignation(e.target.value)}
                  placeholder="e.g. Assistant Professor, Lecturer"
                />
              </div>
            </div>
          </section>

          {/* RIGHT: Live A4 Preview & Action Toolbar */}
          <section className={`cp-preview-wrapper ${mobileTab === "edit" ? "hidden lg:block" : ""}`}>
            {/* Action Bar */}
            <div className="cp-toolbar">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportWord}
                  disabled={busyExport !== null}
                  className="cp-action-btn primary"
                  title="Download editable Microsoft Word file"
                >
                  {busyExport === "docx" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCode className="w-4 h-4" />}
                  Word (.docx)
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={busyExport !== null}
                  className="cp-action-btn secondary"
                  title="Download PDF document"
                >
                  {busyExport === "pdf" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  PDF
                </button>

                <button
                  type="button"
                  onClick={handleExportImage}
                  disabled={busyExport !== null}
                  className="cp-action-btn secondary"
                  title="Download High-Res JPG"
                >
                  {busyExport === "image" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileImage className="w-4 h-4" />}
                  JPG
                </button>
              </div>

              <button
                type="button"
                onClick={triggerPrint}
                className="cp-action-btn secondary"
                title="Print 1-Page A4 directly"
              >
                <Printer className="w-4 h-4" />
                Print A4
              </button>
            </div>

            {/* A4 Paper Viewport */}
            <div className="cp-paper-viewport">
              <article ref={paperRef} id="printable-cover-sheet" className="cp-paper-sheet">
                {/* 1. Official DIU Logo */}
                <div className="cp-paper-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/diu_coverpage_logo.png"
                    alt="Daffodil International University"
                    className="doc-logo"
                  />
                </div>

                {/* 2. Document Title */}
                <h1 className="cp-paper-title">{reportTitle || "Theory Assignment Report"}</h1>

                {/* 2.1 Assignment No & Topic */}
                {(assignmentNo || assignmentTopic) && (
                  <div className="cp-paper-assignment-meta">
                    {assignmentNo && (
                      <div className="cp-paper-assignment-no">Assignment No: {assignmentNo}</div>
                    )}
                    {assignmentTopic && (
                      <div className="cp-paper-assignment-topic">Topic: {assignmentTopic}</div>
                    )}
                  </div>
                )}

                {/* 3. Rubric Evaluation Table */}
                {includeRubric && (
                  <table className="cp-rubric-table">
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
                      <tr>
                        <th colSpan={7} className="cp-rubric-head">
                          Only for the course Teacher
                        </th>
                      </tr>
                      <tr>
                        <td colSpan={2}></td>
                        <th className="cp-rubric-col-title">
                          Needs
                          <br />
                          Improvement
                        </th>
                        <th className="cp-rubric-col-title">Developing</th>
                        <th className="cp-rubric-col-title">Sufficient</th>
                        <th className="cp-rubric-col-title">
                          Above
                          <br />
                          Average
                        </th>
                        <th className="cp-rubric-col-title">
                          Total
                          <br />
                          Mark
                        </th>
                      </tr>
                      <tr>
                        <td colSpan={2} className="cp-rubric-percent">
                          Allocate mark &amp; Percentage
                        </td>
                        <td className="cp-rubric-percent">25%</td>
                        <td className="cp-rubric-percent">50%</td>
                        <td className="cp-rubric-percent">75%</td>
                        <td className="cp-rubric-percent">100%</td>
                        <td className="cp-rubric-percent">5</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: "bold", padding: "4px 6px" }}>Level of Content</td>
                        <td style={{ fontWeight: "bold", textAlign: "center" }}>1</td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: "bold", padding: "4px 6px" }}>Development</td>
                        <td style={{ fontWeight: "bold", textAlign: "center" }}>2</td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: "bold", padding: "4px 6px" }}>Spelling &amp; Grammar</td>
                        <td style={{ fontWeight: "bold", textAlign: "center" }}>1</td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: "bold", padding: "4px 6px" }}>Organisation and Formatting</td>
                        <td style={{ fontWeight: "bold", textAlign: "center" }}>1</td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr>
                        <td
                          colSpan={6}
                          style={{ fontWeight: "bold", textAlign: "right", padding: "4px 8px" }}
                        >
                          Total obtained mark
                        </td>
                        <td></td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: "bold", verticalAlign: "top", padding: "4px 6px" }}>
                          Comments
                        </td>
                        <td colSpan={6} style={{ height: "48px" }}></td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {/* 4. Student & Course Information */}
                <div className="cp-details-section">
                  <div className="cp-detail-line">
                    <span className="cp-detail-label">Semester:</span>
                    <span className="cp-detail-val">{semester || "Fall 2026"}</span>
                  </div>

                  {!isGroupAssignment ? (
                    <>
                      <div className="cp-detail-line">
                        <span className="cp-detail-label">Student Name:</span>
                        <span className="cp-detail-val">
                          {studentName || "...................................................."}
                        </span>
                      </div>
                      <div className="cp-detail-line">
                        <span className="cp-detail-label">Student ID:</span>
                        <span className="cp-detail-val">
                          {studentId || "...................................................."}
                        </span>
                      </div>
                      <div className="cp-detail-row-2">
                        <div className="cp-detail-line">
                          <span className="cp-detail-label">Batch:</span>
                          <span className="cp-detail-val">{batch || "............"}</span>
                        </div>
                        <div className="cp-detail-line">
                          <span className="cp-detail-label">Section:</span>
                          <span className="cp-detail-val">{section || "............"}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="cp-detail-label block mb-1">Group Members:</span>
                      <table className="cp-group-table">
                        <thead>
                          <tr>
                            <th style={{ width: "8%" }}>SL</th>
                            <th style={{ width: "52%" }}>Student Name</th>
                            <th style={{ width: "40%" }}>Student ID</th>
                          </tr>
                        </thead>
                        <tbody>
                          {groupMembers.map((m, idx) => (
                            <tr key={idx}>
                              <td style={{ textAlign: "center" }}>{idx + 1}</td>
                              <td>{m.name || "...................................................."}</td>
                              <td style={{ textAlign: "center" }}>{m.id || "........................"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="cp-detail-row-2">
                        <div className="cp-detail-line">
                          <span className="cp-detail-label">Batch:</span>
                          <span className="cp-detail-val">{batch || "............"}</span>
                        </div>
                        <div className="cp-detail-line">
                          <span className="cp-detail-label">Section:</span>
                          <span className="cp-detail-val">{section || "............"}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="cp-detail-row-2">
                    <div className="cp-detail-line">
                      <span className="cp-detail-label">Course Code:</span>
                      <span className="cp-detail-val">{courseCode || "............"}</span>
                    </div>
                    <div className="cp-detail-line">
                      <span className="cp-detail-label">Course Name:</span>
                      <span className="cp-detail-val">
                        {courseName || "...................................................."}
                      </span>
                    </div>
                  </div>

                  <div className="cp-detail-line">
                    <span className="cp-detail-label">Course Teacher Name:</span>
                    <span className="cp-detail-val">
                      {teacherName || "...................................................."}
                    </span>
                  </div>

                  <div className="cp-detail-line">
                    <span className="cp-detail-label">Designation:</span>
                    <span className="cp-detail-val">
                      {teacherDesignation || "...................................................."}
                    </span>
                  </div>

                  <div className="cp-detail-line">
                    <span className="cp-detail-label">Submission Date:</span>
                    <span className="cp-detail-val">
                      {submissionDate || "....... / ....... / 2026"}
                    </span>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
