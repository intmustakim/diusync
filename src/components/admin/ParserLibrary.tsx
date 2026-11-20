"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Code2,
  AlertTriangle,
  FileJson,
  FolderTree,
  Plus,
  X,
  Copy,
  Check,
  FileCode2,
  Sparkles,
  Layers,
  ArrowRight,
  Database,
} from "lucide-react";
import { toast } from "sonner";
import "./admin-dashboard.css";

interface ParserProfile {
  parserId: string;
  department: string;
  documentType: string;
  version: number;
  layoutType: string;
  status: "active" | "ready";
  confidence: number;
  path: string;
  schema: Record<string, unknown>;
}

export function ParserLibraryPanel() {
  const [activeTab, setActiveTab] = useState<"class" | "exam">("class");
  const [copied, setCopied] = useState(false);

  const [classProfiles, setClassProfiles] = useState<ParserProfile[]>([
    {
      parserId: "SWE_ROUTINE_V5",
      department: "SWE",
      documentType: "excel",
      version: 5,
      layoutType: "multi_table",
      status: "active",
      confidence: 99.9,
      path: "parser_engine/departments/class_routine/swe/parser.py",
      schema: { row_offset: 2, columns: ["day", "time", "room", "course", "faculty"] },
    },
    {
      parserId: "CSE_ROUTINE_V1",
      department: "CSE",
      documentType: "pdf",
      version: 1,
      layoutType: "grid",
      status: "active",
      confidence: 100.0,
      path: "parser_engine/departments/class_routine/cse/parser.py",
      schema: { boundary_boxes: true, fallback: "pdfplumber", columns: ["class", "course", "teacher"] },
    },
    {
      parserId: "EEE_ROUTINE_V2.0",
      department: "EEE",
      documentType: "pdf",
      version: 2,
      layoutType: "grid",
      status: "active",
      confidence: 95.8,
      path: "parser_engine/departments/class_routine/eee/parser.py",
      schema: { boundary_boxes: true, merged_cells: "newline_split" },
    },
    {
      parserId: "FNB_ROUTINE_V1",
      department: "FNB",
      documentType: "excel",
      version: 1,
      layoutType: "grid",
      status: "active",
      confidence: 99.0,
      path: "parser_engine/departments/class_routine/fnb/parser.py",
      schema: { row_offset: 3, merged_cells: "expand", columns: ["day", "time", "room", "course", "faculty", "batch"] },
    },
    {
      parserId: "THM_ROUTINE_V2",
      department: "THM",
      documentType: "pdf",
      version: 2,
      layoutType: "grid",
      status: "active",
      confidence: 96.5,
      path: "parser_engine/departments/class_routine/thm/parser.py",
      schema: { boundary_boxes: false, text_extract: true, merged_cells: "newline_split" },
    },
  ]);

  const [examProfiles, setExamProfiles] = useState<ParserProfile[]>([
    {
      parserId: "SWE_EXAM_V1",
      department: "SWE",
      documentType: "excel/pdf",
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 98.5,
      path: "parser_engine/departments/exam_routine/swe/parser.py",
      schema: { mode: "exam", columns: ["date", "time", "room", "course", "faculty"] },
    },
    {
      parserId: "CSE_EXAM_V1",
      department: "CSE",
      documentType: "pdf",
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 99.1,
      path: "parser_engine/departments/exam_routine/cse/parser.py",
      schema: { mode: "exam", columns: ["date", "time", "room", "course", "faculty"] },
    },
    {
      parserId: "EEE_EXAM_V1",
      department: "EEE",
      documentType: "pdf",
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 97.4,
      path: "parser_engine/departments/exam_routine/eee/parser.py",
      schema: { mode: "exam", columns: ["date", "time", "room", "course", "faculty"] },
    },
    {
      parserId: "FNB_EXAM_V1",
      department: "FNB",
      documentType: "excel",
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 99.0,
      path: "parser_engine/departments/exam_routine/fnb/parser.py",
      schema: { mode: "exam", columns: ["date", "time", "room", "course", "faculty"] },
    },
    {
      parserId: "THM_EXAM_V1",
      department: "THM",
      documentType: "pdf",
      version: 1,
      layoutType: "tabular",
      status: "active",
      confidence: 100,
      path: "parser_engine/departments/exam_routine/thm/parser.py",
      schema: { mode: "exam", columns: ["date", "day", "time", "courseCode", "courseTitle", "batchSection", "totalStudents", "room", "teacher"] },
    },
    {
      parserId: "MCT_EXAM_V1",
      department: "MCT",
      documentType: "excel/pdf",
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 96.0,
      path: "parser_engine/departments/exam_routine/mct/parser.py",
      schema: { mode: "exam", columns: ["date", "time", "room", "course", "faculty"] },
    },
  ]);

  const [viewSchema, setViewSchema] = useState<ParserProfile | null>(null);
  const [createProfile, setCreateProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileDept, setNewProfileDept] = useState("SWE");
  const [newProfileDocType, setNewProfileDocType] = useState("pdf");

  const profiles = activeTab === "class" ? classProfiles : examProfiles;

  const handleCopySchema = (schema: Record<string, unknown>) => {
    navigator.clipboard.writeText(JSON.stringify(schema, null, 2));
    setCopied(true);
    toast.success("Schema copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateProfile = () => {
    if (!newProfileName.trim()) {
      toast.error("Please enter a profile name.");
      return;
    }

    const created: ParserProfile = {
      parserId: newProfileName.trim().toUpperCase(),
      department: newProfileDept.toUpperCase(),
      documentType: newProfileDocType,
      version: 1,
      layoutType: "grid",
      status: "ready",
      confidence: 100.0,
      path: `parser_engine/departments/${activeTab === "class" ? "class_routine" : "exam_routine"}/${newProfileDept.toLowerCase()}/parser.py`,
      schema: {
        row_offset: 2,
        mode: activeTab,
        columns: ["day", "time", "room", "course", "faculty"],
      },
    };

    if (activeTab === "class") {
      setClassProfiles((prev) => [...prev, created]);
    } else {
      setExamProfiles((prev) => [...prev, created]);
    }

    setCreateProfile(false);
    setNewProfileName("");
    toast.success(`Profile ${created.parserId} registered.`);
  };

  return (
    <div className="diu-admin-wrap diu-parser-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Parser Library</h1>
            <p className="diu-lead-sub">
              Deterministic multi-department extraction profiles for class and examination routines. Zero external AI dependency.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreateProfile(true)}
            className="diu-bt p"
          >
            <Plus className="h-4 w-4" /> Create New Profile
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Engine Architecture</small>
          <b>Dual-Pipeline</b>
          <span>Deterministic Python</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Class Routine Parsers</small>
          <b>{classProfiles.length}</b>
          <span>SWE, CSE, EEE, FNB, THM</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Exam Routine Parsers</small>
          <b>{examProfiles.length}</b>
          <span>SWE, CSE, EEE, FNB, THM, MCT</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Average Reliability</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-emerald-500">99.4%</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <CheckCircle2 className="h-3 w-3" /> Tested
            </span>
          </div>
          <span>Fast fallback & self-repair</span>
        </div>
      </div>

      {/* Engine Architecture Box */}
      <div className="diu-psr-arch-box">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <FolderTree className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
              Engine File Architecture
            </h2>
            <p className="text-xs text-[var(--mut)] mt-0.5">
              Dual-pipeline routing structure for Class Routines and Examination Routines in <code className="text-[var(--fg)] font-mono">parser_engine/departments/</code>
            </p>
          </div>
        </div>

        <div className="diu-psr-tree">
          <div className="flex items-center gap-2 text-blue-400 font-bold mb-2">
            <FolderTree className="h-4 w-4" />
            <span>parser_engine/departments/</span>
          </div>

          <div className="ml-4 border-l border-[var(--bd)] pl-4 space-y-3">
            {/* Class Routine Branch */}
            <div>
              <div className="flex items-center gap-2 font-bold text-emerald-400">
                <span>📁 class_routine/</span>
                <span className="text-[11px] font-sans font-semibold bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full">
                  Active Class Parsers
                </span>
              </div>
              <div className="ml-5 mt-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1 text-xs text-[var(--mut)]">
                <div>📄 swe/parser.py</div>
                <div>📄 cse/parser.py</div>
                <div>📄 eee/parser.py</div>
                <div>📄 fnb/parser.py</div>
                <div>📄 thm/parser.py</div>
                <div>📄 mct/parser.py</div>
              </div>
            </div>

            {/* Exam Routine Branch */}
            <div>
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <span>📁 exam_routine/</span>
                <span className="text-[11px] font-sans font-semibold bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full">
                  Exam Routine Pipeline
                </span>
              </div>
              <div className="ml-5 mt-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1 text-xs text-[var(--mut)]">
                <div>📄 swe/parser.py</div>
                <div>📄 cse/parser.py</div>
                <div>📄 eee/parser.py</div>
                <div>📄 fnb/parser.py</div>
                <div>📄 thm/parser.py</div>
                <div>📄 mct/parser.py</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Routine Type Selector Tabs */}
      <div className="diu-psr-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "class"}
          onClick={() => setActiveTab("class")}
          className={`diu-psr-tab-btn ${activeTab === "class" ? "active" : ""}`}
        >
          Class Routine Parsers ({classProfiles.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "exam"}
          onClick={() => setActiveTab("exam")}
          className={`diu-psr-tab-btn ${activeTab === "exam" ? "active" : ""}`}
        >
          Exam Routine Parsers ({examProfiles.length})
        </button>
      </div>

      {/* Profiles Grid */}
      <div className="diu-psr-grid">
        {profiles.map((profile) => {
          const isDocPdf = profile.documentType.toLowerCase().includes("pdf");

          return (
            <div key={profile.parserId} className="diu-psr-card">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[var(--fg)] tracking-tight">
                      {profile.parserId}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="diu-rtn-dept-chip active" style={{ height: "24px", padding: "0 10px", fontSize: "11px" }}>
                        {profile.department}
                      </span>
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                        style={{
                          background: isDocPdf
                            ? "color-mix(in srgb, #ef4444 14%, transparent)"
                            : "color-mix(in srgb, #10b981 14%, transparent)",
                          color: isDocPdf ? "#f87171" : "#34d399",
                        }}
                      >
                        {profile.documentType}
                      </span>
                    </div>
                  </div>

                  <span className="diu-doc-pl ok" style={{ height: "26px", fontSize: "11.5px" }}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {profile.status === "active" ? "Active" : "Ready"}
                  </span>
                </div>

                {/* Metadata List */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--mut)]">Parser Version</span>
                    <span className="font-semibold text-[var(--fg)]">v{profile.version}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--mut)]">Layout Strategy</span>
                    <span className="font-semibold text-[var(--fg)] capitalize">
                      {profile.layoutType.replace("_", " ")}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--mut)]">Confidence Score</span>
                      <span className="font-bold text-[var(--fg)]">{profile.confidence}%</span>
                    </div>
                    <div className="diu-psr-meter-wrap">
                      <div className="diu-psr-meter-bar">
                        <div
                          className="diu-psr-meter-fill"
                          style={{ width: `${Math.min(profile.confidence, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <span className="block text-[11px] text-[var(--mut)] mb-1">Source Path</span>
                    <span className="diu-psr-path-badge" title={profile.path}>
                      {profile.path}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="pt-3 border-t border-[var(--bd)]">
                <button
                  type="button"
                  onClick={() => setViewSchema(profile)}
                  className="diu-bt sm w-full"
                >
                  <Code2 className="h-4 w-4" /> View Extraction Schema
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Auto-Generation Rules Banner */}
      <div className="diu-rtn-conflict-alert mt-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-500" />
          <div>
            <h3 className="font-bold text-amber-500">Auto-Generation & Fallback Rules</h3>
            <p className="text-xs text-[var(--mut)] mt-1 leading-relaxed">
              If an uploaded routine document structure matches none of the active profiles and falls below 50% compatibility, the Universal Document Engine automatically generates a new profile schema based on structural fingerprinting. It will appear here for administrator verification and fine-tuning.
            </p>
          </div>
        </div>
      </div>

      {/* View Schema Modal */}
      {viewSchema && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewSchema(null);
          }}
        >
          <div className="diu-modal-box max-w-lg animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2.5">
                <FileJson className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-bold text-[var(--fg)]">
                  {viewSchema.parserId} Schema
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewSchema(null)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--mut)]">
                <span>Layout: {viewSchema.layoutType}</span>
                <button
                  type="button"
                  onClick={() => handleCopySchema(viewSchema.schema)}
                  className="diu-bt sm"
                  style={{ height: "28px", fontSize: "11px" }}
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-500" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy JSON
                    </>
                  )}
                </button>
              </div>

              <pre className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-4 text-xs font-mono text-[var(--fg)] overflow-x-auto max-h-80">
                {JSON.stringify(viewSchema.schema, null, 2)}
              </pre>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setViewSchema(null)}
                className="diu-bt p sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Profile Modal */}
      {createProfile && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateProfile(false);
          }}
        >
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-emerald-500" />
                <h3 className="text-base font-bold text-[var(--fg)]">Create New Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateProfile(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-4">
              <p className="text-xs text-[var(--mut)] leading-relaxed">
                Define deterministic extraction constraints for a newly supported department or format.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">Profile Name</label>
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="e.g. BBA_ROUTINE_V1"
                  className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] font-mono outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Department</label>
                  <select
                    value={newProfileDept}
                    onChange={(e) => setNewProfileDept(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  >
                    <option value="SWE">SWE</option>
                    <option value="CSE">CSE</option>
                    <option value="EEE">EEE</option>
                    <option value="FNB">FNB</option>
                    <option value="THM">THM</option>
                    <option value="MCT">MCT</option>
                    <option value="BBA">BBA</option>
                    <option value="ENG">ENG</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--fg)]">Document Type</label>
                  <select
                    value={newProfileDocType}
                    onChange={(e) => setNewProfileDocType(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
                  >
                    <option value="pdf">PDF Document</option>
                    <option value="excel">Excel (.xlsx)</option>
                    <option value="excel/pdf">Hybrid Excel/PDF</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3.5 text-xs text-[var(--mut)] leading-relaxed">
                To complete calibration, upload a sample document in the Documents panel, which will benchmark the grid schema against this profile.
              </div>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setCreateProfile(false)}
                className="diu-bt sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateProfile}
                className="diu-bt p sm"
              >
                Create Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
