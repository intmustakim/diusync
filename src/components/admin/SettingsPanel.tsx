import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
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
} from "lucide-react";
import { dbWrite, useSiteConfig, useDepartments, useDbValue } from "@/lib/db";
import { adminAuth } from "@/lib/auth";
import { aiProviderStatus } from "@/lib/ai.functions";
import { AdminButton, Card, Field, Panel } from "./ui";
import type { ExamTerm } from "@/lib/types";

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

  useEffect(() => {
    aiProviderStatus()
      .then((result) =>
        setStatus(
          result.configured
            ? "Connected"
            : "Not configured — add an AI key to enable document extraction.",
        ),
      )
      .catch(() => setStatus("Unavailable"));
  }, []);

  useEffect(() => {
    if (!dirty && config?.examMode) {
      setExamMode({
        enabled: !!config.examMode.enabled,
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
          ? "Exam Mode is now ACTIVE across the website."
          : "Exam Mode turned OFF. Normal class routines restored.",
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
    <Panel
      title="Settings & System Mode"
      description="Configure site-wide examination routine mode, processing engines, and administrative credentials."
      actions={
        <AdminButton
          onClick={() => void saveExamMode()}
          disabled={!dirty || saving}
          className="gap-2"
        >
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
        </AdminButton>
      }
    >
      {/* EXAM MODE TOGGLE & CONTROLS */}
      <Card className="space-y-6 border-primary/20 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-foreground">
                Exam Mode (পরীক্ষা মোড)
              </h2>
              {examMode.enabled ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  Active · Exam Routine Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  Inactive · Normal Class Routine
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              When Exam Mode is <strong>ON</strong>, the website displays the <strong>Examination Routine</strong> across the Homepage, Batch Wise Search, and My Routine with the exact same layout and interface. Turning it <strong>OFF</strong> instantly switches back to normal Class Routines.
            </p>
          </div>

          <label className="relative inline-flex cursor-pointer items-center shrink-0">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={examMode.enabled}
              onChange={(e) => handleToggle(e.target.checked)}
            />
            <div className="peer h-7 w-12 rounded-full bg-secondary after:absolute after:start-[3px] after:top-[3px] after:h-5.5 after:w-5.5 after:rounded-full after:border after:border-border after:bg-card after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-5 peer-checked:after:border-white" />
          </label>
        </div>

        {/* Detailed configuration when Exam Mode is configured */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Examination Term
            </label>
            <select
              value={examMode.term}
              onChange={(e) => {
                setDirty(true);
                setExamMode({ ...examMode, term: e.target.value as any });
              }}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="mid">Mid Term Examination (মিডটার্ম)</option>
              <option value="final">Final Examination (ফাইনাল)</option>
              <option value="all">All / Special Exams</option>
            </select>
          </div>

          <Field
            label="Banner Notice for Students"
            value={examMode.notice}
            placeholder="e.g. Fall 2026 Midterm Examination Routine is active."
            onChange={(v) => {
              setDirty(true);
              setExamMode({ ...examMode, notice: v });
            }}
          />
        </div>

        {/* Department-wise Exam Routine Coverage */}
        <div className="rounded-xl border border-border/70 bg-secondary/15 p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Department Exam Routine Coverage
            </h3>
            <Link
              href="/main/system/documents"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              <UploadCloud className="h-3.5 w-3.5" /> Upload New Exam Routine
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {departments.map((dept) => {
              const hasExam = !!activeExams?.[dept.id];
              const hasClass = !!activeClasses?.[dept.id];
              return (
                <div
                  key={dept.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                    hasExam
                      ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
                      : "border-border/60 bg-background/50 text-muted-foreground"
                  }`}
                >
                  <span className="font-semibold uppercase">{dept.id}</span>
                  <span className="flex items-center gap-1 text-[11px]">
                    {hasExam ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" /> Exam Live
                      </>
                    ) : (
                      <>
                        <X className="h-3 w-3 text-amber-500" /> No Exam Routine
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* ACCOUNT & ENGINE INFORMATION */}
      <Card className="space-y-3 text-sm">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" /> Admin Account & Engine Details
        </h2>
        <div className="space-y-1 text-xs sm:text-sm text-muted-foreground">
          <p className="break-words">
            <span className="font-medium text-foreground">Signed in as: </span>
            <span className="font-mono">{email}</span>
          </p>
          <p className="break-all">
            <span className="font-medium text-foreground">Account ID: </span>
            <span className="font-mono text-xs">{uid}</span>
          </p>
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="font-medium text-foreground">Document engine: </span>
            <span className="font-semibold text-foreground">{status}</span>
            {status === "Connected" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
                </span>
                Algorithmic Engine · Deterministic Core v3.0
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* PASSWORD RESET */}
      <Card>
        <h2 className="text-sm font-semibold">Change Administrative Password</h2>
        <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
          A secure password reset link will be sent to <strong>{email}</strong>.
        </p>
        <div className="mt-3">
          <AdminButton
            variant="ghost"
            onClick={async () => {
              try {
                await adminAuth.resetPassword(email);
                toast.success(`Reset link sent to ${email}`);
              } catch (err: any) {
                toast.error("Failed to send reset link: " + err.message);
              }
            }}
          >
            Send reset email
          </AdminButton>
        </div>
      </Card>
    </Panel>
  );
}
