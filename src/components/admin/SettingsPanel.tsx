"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { auth } from "@/lib/firebase";
import {
  GraduationCap,
  CalendarClock,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  UploadCloud,
  ShieldCheck,
  Building2,
  Check,
  X,
  Layers,
  Cpu,
  Image as ImageIcon,
  Key,
  ExternalLink,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { dbWrite, useSiteConfig, useDepartments, useDbValue } from "@/lib/db";
import { aiProviderStatus } from "@/lib/ai.functions";
import type { ExamTerm } from "@/lib/types";
import "./admin-dashboard.css";

export function SettingsPanel({ email, uid }: { email: string; uid: string }) {
  const { config } = useSiteConfig();
  const { departments } = useDepartments();
  const { data: activeExams } = useDbValue<Record<string, string>>("routines/activeExam");
  const { data: activeClasses } = useDbValue<Record<string, string>>("routines/active");

  const [examMode, setExamMode] = useState<{
    enabled: boolean;
    term: ExamTerm | "all";
    notice: string;
  }>({
    enabled: false,
    term: "mid",
    notice: "Examination Routine is currently in effect.",
  });

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string>("Checking...");

  // ImgBB Cloud Storage Configuration
  const [imgbbKey, setImgbbKey] = useState("");
  const [imgbbTesting, setImgbbTesting] = useState(false);
  const [imgbbSaving, setImgbbSaving] = useState(false);
  const [imgbbStatus, setImgbbStatus] = useState<{
    tested: boolean;
    success?: boolean;
    message?: string;
  }>({ tested: false });

  // Handnotes Upload Rate Limit Toggle (default: false / off)
  const [uploadLimitEnabled, setUploadLimitEnabled] = useState(false);
  const [uploadLimitSaving, setUploadLimitSaving] = useState(false);

  useEffect(() => {
    setUploadLimitEnabled(Boolean(config?.notesUploadRateLimitEnabled));
  }, [config?.notesUploadRateLimitEnabled]);

  const toggleUploadRateLimit = async () => {
    const nextVal = !uploadLimitEnabled;
    setUploadLimitEnabled(nextVal);
    setUploadLimitSaving(true);
    try {
      await dbWrite.setSiteConfig({ notesUploadRateLimitEnabled: nextVal });
      toast.success(
        nextVal
          ? "Handnotes upload rate limit enabled (5/hr IP, 3/hr email)"
          : "Handnotes upload rate limit turned OFF (unlimited uploads)"
      );
    } catch {
      setUploadLimitEnabled(!nextVal);
      toast.error("Failed to update upload limit setting.");
    } finally {
      setUploadLimitSaving(false);
    }
  };

  useEffect(() => {
    if (config?.imgbbApiKey) {
      setImgbbKey(config.imgbbApiKey);
    }
  }, [config?.imgbbApiKey]);

  const testImgbb = async () => {
    setImgbbTesting(true);
    setImgbbStatus({ tested: false });
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch("/api/admin/test-imgbb", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ apiKey: imgbbKey.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setImgbbStatus({
          tested: true,
          success: true,
          message: data.message || "Connection active and working!",
        });
        toast.success("ImgBB API Key verified successfully!");
      } else {
        setImgbbStatus({
          tested: true,
          success: false,
          message: data.error || "Connection failed.",
        });
        toast.error("ImgBB test failed: " + (data.error || "Invalid key"));
      }
    } catch (err: any) {
      setImgbbStatus({
        tested: true,
        success: false,
        message: err.message || "Network error testing ImgBB.",
      });
      toast.error("Network error: " + err.message);
    } finally {
      setImgbbTesting(false);
    }
  };

  const saveImgbbKey = async () => {
    if (!imgbbKey.trim()) {
      toast.error("Please enter an ImgBB API key to save.");
      return;
    }
    setImgbbSaving(true);
    try {
      await dbWrite.setSiteSection("imgbbApiKey", imgbbKey.trim());
      toast.success("ImgBB API Key saved to site configuration!");
    } catch (err: any) {
      toast.error("Failed to save key: " + err.message);
    } finally {
      setImgbbSaving(false);
    }
  };

  useEffect(() => {
    aiProviderStatus()
      .then((result) =>
        setStatus(
          result.configured
            ? "Connected"
            : "Deterministic fallback active (AI key optional)"
        )
      )
      .catch(() => setStatus("Deterministic fallback active"));
  }, []);

  useEffect(() => {
    if (!dirty && config?.examMode) {
      setExamMode({
        enabled: Boolean(config.examMode.enabled),
        term: (config.examMode.term as ExamTerm | "all") || "mid",
        notice: config.examMode.notice || "Examination Routine is currently in effect.",
      });
    }
  }, [config, dirty]);

  const saveExamMode = async (updatedMode?: typeof examMode) => {
    const toSave = updatedMode || examMode;
    setSaving(true);
    try {
      await dbWrite.setSiteSection("examMode", {
        ...toSave,
        updatedAt: Date.now(),
        updatedBy: email,
      });
      setDirty(false);
      toast.success(
        toSave.enabled
          ? "Campus Exam Mode is now ACTIVE across DIU Sync."
          : "Exam Mode turned OFF. Regular class routines restored."
      );
    } catch (err: any) {
      console.error("Failed to save exam mode:", err);
      toast.error("Failed to save settings: " + (err.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (checked: boolean) => {
    const next = { ...examMode, enabled: checked };
    setExamMode(next);
    setDirty(true);
    void saveExamMode(next);
  };

  return (
    <div className="diu-admin-wrap diu-settings-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Settings & System Mode</h1>
            <p className="diu-lead-sub">
              Manage campus-wide examination mode, routine display priority, and document parser provider connections.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void saveExamMode()}
            disabled={!dirty || saving}
            className="diu-bt p"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Campus Exam Mode</small>
          <div className="flex items-center gap-2 mt-1">
            <b className={`text-xl ${examMode.enabled ? "text-amber-500" : "text-emerald-500"}`}>
              {examMode.enabled ? "EXAM ACTIVE" : "REGULAR CLASSES"}
            </b>
            <span className={`diu-doc-pl ${examMode.enabled ? "wn" : "ok"}`} style={{ height: "24px", fontSize: "11px" }}>
              {examMode.enabled ? <CalendarClock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
              {examMode.enabled ? "Exam Live" : "Class Live"}
            </span>
          </div>
          <span>{examMode.enabled ? "Exam routine displayed by default" : "Normal weekly routine"}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Selected Exam Term</small>
          <b className="capitalize">{examMode.term} Term</b>
          <span>Applies site-wide</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Extraction Engine</small>
          <b>Deterministic</b>
          <span>{status}</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Admin Identity</small>
          <b className="text-sm font-mono truncate">{email}</b>
          <span>Role: Super Admin</span>
        </div>
      </div>

      {/* Exam Mode Toggle Card */}
      <div
        className={`diu-card p-6 mt-6 transition-all ${
          examMode.enabled ? "border-amber-500/50 bg-amber-500/5" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--bd)] pb-5">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                examMode.enabled
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-[var(--sub)] text-[var(--mut)]"
              }`}
            >
              <CalendarClock className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
                Campus-Wide Exam Mode Switch
              </h2>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                When enabled, student routine views will automatically spotlight exam schedules over regular weekly classes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle(!examMode.enabled)}
            className={`px-5 py-2.5 rounded-full font-bold text-xs flex items-center gap-2 transition-all ${
              examMode.enabled
                ? "bg-amber-500 text-black shadow-lg shadow-amber-500/30"
                : "bg-[var(--sub)] text-[var(--fg)] border border-[var(--bd)] hover:border-[var(--fg)]"
            }`}
          >
            {examMode.enabled ? "EXAM MODE ON (CLICK TO DISABLE)" : "ENABLE EXAM MODE"}
          </button>
        </div>

        <div className="pt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--fg)]">Active Exam Term</label>
            <div className="flex gap-2">
              {(["mid", "final", "all"] as const).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setDirty(true);
                    setExamMode({ ...examMode, term });
                  }}
                  className={`diu-rtn-pill-btn ${examMode.term === term ? "active" : ""}`}
                >
                  {term === "mid" ? "Midterm Examinations" : term === "final" ? "Final Examinations" : "All Exams"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <label className="text-xs font-semibold text-[var(--fg)]">Student Banner Notice</label>
            <input
              type="text"
              value={examMode.notice}
              onChange={(e) => {
                setDirty(true);
                setExamMode({ ...examMode, notice: e.target.value });
              }}
              placeholder="e.g. Midterm Examination Routine is currently in effect."
              className="w-full h-10 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>
        </div>
      </div>

      {/* Department Routine Mapping Overview */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
              Department Routine Sync Status
            </h2>
            <p className="text-xs text-[var(--mut)] mt-0.5">
              Live class routines and exam routines currently active across departments.
            </p>
          </div>
          <Link href="/main/system/versions" className="diu-bt sm">
            <Layers className="h-3.5 w-3.5" /> Manage Versions
          </Link>
        </div>

        <div className="space-y-2 pt-2">
          {departments.map((dept) => {
            const liveClass = activeClasses?.[dept.id];
            const liveExam = activeExams?.[dept.id];

            return (
              <div
                key={dept.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--bd)] bg-[var(--card-sub)]"
              >
                <div className="flex items-center gap-3">
                  <span className="diu-rtn-dept-chip active" style={{ height: "26px", fontSize: "11px", padding: "0 8px" }}>
                    {dept.shortName || dept.id}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-[var(--fg)]">{dept.name}</h3>
                    <span className="text-[11px] font-mono text-[var(--mut)]">dept_id: {dept.id}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[11px] text-[var(--mut)] block">Class Routine</span>
                    <span className="text-xs font-bold text-[var(--fg)]">
                      {liveClass || "None Active"}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-[var(--mut)] block">Exam Routine</span>
                    <span className="text-xs font-bold text-amber-500">
                      {liveExam || "None Active"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ImgBB Cloud Image Storage Configuration */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fg)] tracking-tight flex items-center gap-2">
                ImgBB Cloud Image Storage
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Global CDN
                </span>
              </h2>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                Powers image uploads for both User and Admin panels (Profile pictures, Bug screenshots, Contact files, Promotions, and Faculty photos).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {imgbbStatus.tested ? (
              imgbbStatus.success ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Connected & Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  <AlertCircle className="h-3.5 w-3.5" /> Verification Failed
                </span>
              )
            ) : imgbbKey ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                <ShieldCheck className="h-3.5 w-3.5" /> Key Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                <AlertCircle className="h-3.5 w-3.5" /> Key Required
              </span>
            )}
          </div>
        </div>

        {/* API Key Input and Actions */}
        <div className="p-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[var(--fg)] flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-emerald-400" /> ImgBB API v1 Key
            </label>
            <a
              href="https://api.imgbb.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium"
            >
              Get a Free API Key <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={imgbbKey}
              onChange={(e) => {
                setImgbbKey(e.target.value);
                setImgbbStatus({ tested: false });
              }}
              placeholder="Paste your 32-character ImgBB API Key here"
              className="flex-1 h-10 rounded-xl border border-[var(--bd)] bg-[var(--card)] px-3 text-xs font-mono text-[var(--fg)] outline-none focus:border-emerald-500"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={testImgbb}
                disabled={imgbbTesting || !imgbbKey.trim()}
                className="diu-bt sm flex items-center gap-1.5"
                title="Test connection with ImgBB server"
              >
                {imgbbTesting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {imgbbTesting ? "Testing..." : "Test Connection"}
              </button>

              <button
                type="button"
                onClick={saveImgbbKey}
                disabled={imgbbSaving || !imgbbKey.trim()}
                className="diu-bt sm primary flex items-center gap-1.5"
              >
                {imgbbSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {imgbbSaving ? "Saving..." : "Save Key"}
              </button>
            </div>
          </div>

          {imgbbStatus.tested && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                imgbbStatus.success
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-300"
              }`}
            >
              {imgbbStatus.success ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{imgbbStatus.message}</span>
            </div>
          )}
        </div>

        {/* Integration Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] space-y-1.5">
            <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5 text-blue-400" /> Connected Uploaders
            </span>
            <ul className="text-[11px] text-[var(--mut)] space-y-1 pt-1 list-disc list-inside">
              <li>Student Profile Avatar Upload (<code className="text-[10px]">/profile</code>)</li>
              <li>Bug Report Screenshots (<code className="text-[10px]">/bug</code>)</li>
              <li>Contact Form Attachments (<code className="text-[10px]">/contact</code>)</li>
              <li>Promotion & Ad Banners (<code className="text-[10px]">/promotion</code> & Admin)</li>
              <li>Faculty Profile Photos & Contributor Cards</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] space-y-1.5">
            <span className="text-xs font-bold text-[var(--fg)] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> High-Availability Failover
            </span>
            <p className="text-[11px] text-[var(--mut)] leading-relaxed">
              If ImgBB encounters network issues or reaches daily limits, DIU Sync automatically falls back to secure Firebase storage (<code className="text-[10px]">/api/community-image</code>) seamlessly without breaking user experience.
            </p>
          </div>
        </div>
      </div>

      {/* Handnotes Upload Rate Limit Control */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fg)] tracking-tight flex items-center gap-2">
                Handnotes Upload Rate Limit
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    uploadLimitEnabled
                      ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  }`}
                >
                  {uploadLimitEnabled ? "Limited" : "Unlimited"}
                </span>
              </h2>
              <p className="text-xs text-[var(--mut)] mt-0.5">
                Controls hourly upload limits on <code className="text-[10px]">/handnotes</code> (5 uploads/hr per IP &amp; 3 uploads/hr per student email). Turn OFF for bulk uploads.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={uploadLimitEnabled}
            disabled={uploadLimitSaving}
            onClick={toggleUploadRateLimit}
            className={`diu-bt sm flex items-center gap-2 ${
              uploadLimitEnabled ? "" : "primary"
            }`}
          >
            {uploadLimitSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : uploadLimitEnabled ? (
              "Rate Limit: ON (Click to Turn OFF)"
            ) : (
              "Rate Limit: OFF (Unlimited)"
            )}
          </button>
        </div>
      </div>

      {/* Engine & Processing Architecture */}
      <div className="diu-card p-6 mt-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-blue-400" />
          <h2 className="text-base font-bold text-[var(--fg)] tracking-tight">
            Parser & Engine Health
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] space-y-1.5">
            <span className="text-xs font-bold text-[var(--fg)]">Deterministic Engine</span>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              Dual-pipeline Python extraction engine runs with 100% boundary reliability, zero tokens, and instant response time.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] space-y-1.5">
            <span className="text-xs font-bold text-[var(--fg)]">AI Extraction Fallback</span>
            <p className="text-xs text-[var(--mut)] leading-relaxed">
              Status: <span className="text-emerald-500 font-semibold">{status}</span>. Used for structural fingerprinting and auto-profile generation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
