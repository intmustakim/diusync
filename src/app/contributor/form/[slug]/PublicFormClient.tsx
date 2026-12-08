"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { auth } from "@/lib/firebase";
import { SiteFooter } from "@/components/SiteFooter";
import { uploadImageSafe } from "@/lib/image-upload";
import { normalizeFormSlug } from "@/lib/contributor-forms";
import type { ContributorForm, ContributorFormQuestion } from "@/lib/types";
import "./form.css";

const OTHER_SENTINEL = "__OTHER__";

export function PublicFormClient() {
  const params = useParams<{ slug: string }>();
  const rawSlug = params?.slug || "";
  const slug = normalizeFormSlug(rawSlug);

  const [form, setForm] = useState<ContributorForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [submitterEmail, setSubmitterEmail] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [verifiedEmailToken, setVerifiedEmailToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [sendOtpLoading, setSendOtpLoading] = useState(false);
  const [verifyOtpLoading, setVerifyOtpLoading] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [otherText, setOtherText] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingQId, setUploadingQId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [alreadyResponded, setAlreadyResponded] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const loadForm = useCallback(async () => {
    if (!slug) {
      setLoadError("Invalid form link.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const headers: HeadersInit = {};
      if (typeof (auth as unknown as { authStateReady?: () => Promise<void> }).authStateReady === "function") {
        await (auth as unknown as { authStateReady: () => Promise<void> }).authStateReady().catch(() => undefined);
      }
      const token = await auth.currentUser?.getIdToken().catch(() => undefined);
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(`/api/contributor-forms/${encodeURIComponent(slug)}`, {
        headers,
        cache: "no-store",
      });
      const json = (await res.json().catch(() => null)) as {
        form?: ContributorForm;
        error?: string;
      } | null;

      if (!res.ok || !json?.form) {
        setLoadError(json?.error || "Form not found.");
        setForm(null);
      } else {
        setForm(json.form);
        if (typeof window !== "undefined") {
          document.title = `${json.form.title} — DIU Sync`;
          if (json.form.limitOneResponse) {
            const lockKey = `diusync_form_submitted_${json.form.id}`;
            if (window.localStorage.getItem(lockKey) === "1") {
              setAlreadyResponded(true);
            }
          }
          try {
            const draftRaw = window.localStorage.getItem(`diusync_form_draft_${json.form.id}`);
            if (draftRaw) {
              const parsed = JSON.parse(draftRaw) as {
                submitterEmail?: string;
                answers?: Record<string, string | string[]>;
                otherText?: Record<string, string>;
              };
              if (parsed.submitterEmail) setSubmitterEmail(parsed.submitterEmail);
              if (parsed.answers && typeof parsed.answers === "object") setAnswers(parsed.answers);
              if (parsed.otherText && typeof parsed.otherText === "object") setOtherText(parsed.otherText);
            }
          } catch {
            // ignore corrupted local draft
          }
        }
      }
    } catch {
      setLoadError("Unable to load form right now. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  useEffect(() => {
    if (!form?.id || submittedMsg || alreadyResponded || typeof window === "undefined") {
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          `diusync_form_draft_${form.id}`,
          JSON.stringify({ submitterEmail, answers, otherText })
        );
      } catch {
        // ignore quota issues
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [form?.id, submitterEmail, answers, otherText, submittedMsg, alreadyResponded]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const activeQuestions = useMemo(() => {
    const raw = (form?.questions || []).filter((q) => q.enabled !== false);
    // Keep sections only if at least one active input question appears before the next section
    return raw.filter((q, idx) => {
      if (q.type !== "section") return true;
      for (let i = idx + 1; i < raw.length; i++) {
        if (raw[i].type === "section") break;
        return true;
      }
      return false;
    });
  }, [form]);

  const inputQuestions = useMemo(
    () => activeQuestions.filter((q) => q.type !== "section"),
    [activeQuestions]
  );

  const isQuestionAnswered = useCallback(
    (q: ContributorFormQuestion): boolean => {
      const raw = answers[q.id];
      if (q.type === "checkboxes") {
        const list = Array.isArray(raw) ? raw : [];
        if (list.length === 0) return false;
        if (list.includes(OTHER_SENTINEL)) {
          const nonOther = list.filter((x) => x !== OTHER_SENTINEL);
          return nonOther.length > 0 || Boolean((otherText[q.id] || "").trim());
        }
        return true;
      }
      if (raw === OTHER_SENTINEL) {
        return Boolean((otherText[q.id] || "").trim());
      }
      return typeof raw === "string" && raw.trim().length > 0;
    },
    [answers, otherText]
  );

  const progressStats = useMemo(() => {
    const requiredList = inputQuestions.filter((q) => q.required);
    const total = (form?.collectEmail ? 1 : 0) + requiredList.length;
    if (total === 0) {
      const anyTotal = inputQuestions.length;
      const anyDone = inputQuestions.filter((q) => isQuestionAnswered(q)).length;
      return {
        done: anyDone,
        total: anyTotal,
        pct: anyTotal > 0 ? Math.round((anyDone / anyTotal) * 100) : 100,
        label: "questions answered",
      };
    }

    const emailDone = form?.collectEmail
      ? form.verifyEmailOtp
        ? verifiedEmail &&
          verifiedEmail === submitterEmail.trim().toLowerCase() &&
          verifiedEmailToken
          ? 1
          : 0
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitterEmail.trim())
          ? 1
          : 0
      : 0;
    const reqDone = requiredList.filter((q) => isQuestionAnswered(q)).length;
    const done = emailDone + reqDone;
    return {
      done,
      total,
      pct: Math.round((done / total) * 100),
      label: "required completed",
    };
  }, [form, inputQuestions, isQuestionAnswered, submitterEmail, verifiedEmail, verifiedEmailToken]);

  const setAnswer = (qId: string, val: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }));
    setErrors((prev) => {
      if (!prev[qId]) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const toggleCheckboxOption = (qId: string, option: string) => {
    const current = Array.isArray(answers[qId]) ? (answers[qId] as string[]) : [];
    const exists = current.includes(option);
    const next = exists
      ? current.filter((item) => item !== option)
      : [...current, option];
    setAnswer(qId, next);
  };

  const handleImageUpload = async (qId: string, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be 8 MB or smaller.");
      return;
    }

    setUploadingQId(qId);
    try {
      const uploadRes = await uploadImageSafe(file);
      if (uploadRes.success && uploadRes.url) {
        setAnswer(qId, uploadRes.url);
        toast.success("Image uploaded cleanly!");
      } else {
        toast.error(uploadRes.error || "Image upload failed.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingQId(null);
    }
  };

  const handleSendOtp = async () => {
    if (!form) return;
    const cleanEmail = submitterEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrors((prev) => ({
        ...prev,
        __email: "Please enter a valid email address first.",
      }));
      return;
    }

    setSendOtpLoading(true);
    try {
      const res = await fetch(
        `/api/contributor-forms/${encodeURIComponent(form.slug)}/send-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        simulated?: boolean;
        message?: string;
        error?: string;
      } | null;

      if (!res.ok || !json?.success) {
        toast.error(json?.error || "Failed to send verification code.");
        return;
      }

      setOtpSent(true);
      setOtpCode("");
      setOtpCooldown(45);
      setErrors((prev) => {
        if (!prev.__email) return prev;
        const next = { ...prev };
        delete next.__email;
        return next;
      });
      toast.success(
        json.simulated
          ? "Verification code generated (check server console in local mode)."
          : `6-character verification code sent to ${cleanEmail}!`
      );
    } catch {
      toast.error("Network error sending verification code.");
    } finally {
      setSendOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!form) return;
    const cleanEmail = submitterEmail.trim().toLowerCase();
    const cleanCode = otpCode.trim().toUpperCase();
    if (cleanCode.length !== 6) {
      toast.error("Please enter all 6 characters of your verification code.");
      return;
    }

    setVerifyOtpLoading(true);
    try {
      const res = await fetch(
        `/api/contributor-forms/${encodeURIComponent(form.slug)}/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, otp: cleanCode }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        verifiedToken?: string;
        verifiedEmail?: string;
        error?: string;
      } | null;

      if (!res.ok || !json?.success || !json.verifiedToken) {
        toast.error(json?.error || "Verification code did not match.");
        return;
      }

      setVerifiedEmail(json.verifiedEmail || cleanEmail);
      setVerifiedEmailToken(json.verifiedToken);
      setOtpSent(false);
      setErrors((prev) => {
        if (!prev.__email) return prev;
        const next = { ...prev };
        delete next.__email;
        return next;
      });
      toast.success("Email verified!");
    } catch {
      toast.error("Could not verify code right now.");
    } finally {
      setVerifyOtpLoading(false);
    }
  };

  const handleClearForm = () => {
    setSubmitterEmail("");
    setVerifiedEmail("");
    setVerifiedEmailToken("");
    setOtpSent(false);
    setOtpCode("");
    setAnswers({});
    setOtherText({});
    setErrors({});
    if (form?.id && typeof window !== "undefined") {
      window.localStorage.removeItem(`diusync_form_draft_${form.id}`);
    }
    toast.info("Form inputs cleared.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    const nextErrors: Record<string, string> = {};
    const finalAnswers: Record<string, string | string[]> = {};

    if (form.collectEmail) {
      const trimmedEmail = submitterEmail.trim().toLowerCase();
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        nextErrors.__email = "Please enter a valid email address.";
      } else if (
        form.verifyEmailOtp &&
        (!verifiedEmailToken || verifiedEmail !== trimmedEmail)
      ) {
        nextErrors.__email =
          "Please verify your email address using the 6-character code before submitting.";
      }
    }

    for (const q of inputQuestions) {
      const raw = answers[q.id];

      if (q.type === "checkboxes") {
        const list = Array.isArray(raw) ? raw : [];
        const resolved = list
          .map((item) =>
            item === OTHER_SENTINEL ? (otherText[q.id] || "").trim() : item
          )
          .filter(Boolean);

        if (list.includes(OTHER_SENTINEL) && !(otherText[q.id] || "").trim()) {
          nextErrors[q.id] = "Please specify your 'Other' option or uncheck it.";
          continue;
        }
        if (q.required && resolved.length === 0) {
          nextErrors[q.id] = "Please select at least one option.";
          continue;
        }
        if (resolved.length > 0) finalAnswers[q.id] = resolved;
      } else {
        let strVal = typeof raw === "string" ? raw.trim() : "";
        if (raw === OTHER_SENTINEL) {
          strVal = (otherText[q.id] || "").trim();
          if (!strVal) {
            nextErrors[q.id] = "Please specify your answer for 'Other'.";
            continue;
          }
        }

        if (q.required && !strVal) {
          nextErrors[q.id] = "This question is required.";
          continue;
        }

        if (strVal) {
          if (q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
            nextErrors[q.id] = "Please enter a valid email address.";
            continue;
          }
          if (q.type === "url" && !/^https?:\/\/.+/i.test(strVal)) {
            nextErrors[q.id] = "Please enter a valid URL starting with https:// or http://.";
            continue;
          }
          finalAnswers[q.id] = strVal;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.getElementById(`qcard_${firstKey}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/contributor-forms/${encodeURIComponent(form.slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submitterEmail: form.collectEmail ? submitterEmail.trim() : undefined,
          verifiedEmailToken:
            form.collectEmail && form.verifyEmailOtp
              ? verifiedEmailToken
              : undefined,
          answers: finalAnswers,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        confirmationMessage?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        toast.error(json?.error || "Could not submit your response.");
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.removeItem(`diusync_form_draft_${form.id}`);
        if (form.limitOneResponse) {
          window.localStorage.setItem(`diusync_form_submitted_${form.id}`, "1");
        }
      }

      setSubmittedMsg(
        json.confirmationMessage ||
          form.confirmationMessage ||
          "Thank you! Your response has been recorded."
      );
      toast.success("Response submitted!");
    } catch {
      toast.error("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="dform-page flex min-h-screen flex-col">
        <div className="dform-wrap flex-1 flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--mut)]" />
            <p className="text-sm text-[var(--mut)]">Loading form...</p>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="dform-page flex min-h-screen flex-col">
        <main className="dform-wrap flex-1 py-16">
          <div className="dform-topbar">
            <Link href="/contributor" className="dform-back">
              <ArrowLeft className="h-4 w-4" /> Back to Contributors
            </Link>
          </div>
          <div className="dform-sheet">
            <div className="dform-sheet-body text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--bd)] bg-[var(--sub)]">
                <AlertCircle className="h-5 w-5 text-[var(--mut)]" />
              </div>
              <h1 className="dform-title" style={{ fontSize: 26, marginTop: 0 }}>
                Form unavailable
              </h1>
              <p className="dform-desc mx-auto max-w-md">
                {loadError || "This contributor form could not be found or has been removed."}
              </p>
              <div className="mt-6 flex justify-center">
                <Link href="/contributor" className="dform-btn-primary is-inline">
                  View Contributors Wall
                </Link>
              </div>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const renderClosedOrDone = (
    icon: React.ReactNode,
    heading: string,
    bodyText: string,
    allowRetry: boolean
  ) => (
    <div className="dform-page flex min-h-screen flex-col">
      <main className="dform-wrap flex-1">
        <div className="dform-topbar">
          <Link href="/contributor" className="dform-back">
            <ArrowLeft className="h-4 w-4" /> Back to Contributors
          </Link>
          <span className="dform-code-pill">/{form.slug}</span>
        </div>

        <div className="dform-sheet">
          <div className="dform-sheet-body">
            <span className="dform-eyebrow">
              {icon}
              {form.badgeLabel || "DIUSync Form"}
            </span>
            <h1 className="dform-title">{heading}</h1>
            <p className="dform-desc">{bodyText}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {allowRetry && (
                <button
                  type="button"
                  className="dform-btn-ghost"
                  onClick={() => {
                    setSubmittedMsg(null);
                    setSubmitterEmail("");
                    setAnswers({});
                    setOtherText({});
                    setErrors({});
                  }}
                >
                  <RotateCcw className="h-4 w-4" /> Submit another response
                </button>
              )}
              <Link href="/contributor" className="dform-btn-primary is-inline">
                <ExternalLink className="h-4 w-4" /> Go to Contributors Wall
              </Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );

  if (submittedMsg) {
    return renderClosedOrDone(
      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />,
      "Response recorded",
      submittedMsg,
      !form.limitOneResponse
    );
  }

  if (form.status === "closed") {
    return renderClosedOrDone(
      <Lock className="h-3.5 w-3.5" />,
      form.title,
      form.closedMessage || "This form is currently closed and not accepting new responses.",
      false
    );
  }

  if (alreadyResponded && form.limitOneResponse) {
    return renderClosedOrDone(
      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />,
      "You've already responded",
      "This form accepts one submission per user on this browser. Thank you for participating!",
      false
    );
  }

  return (
    <div className="dform-page flex min-h-screen flex-col">
      <main className="dform-wrap flex-1">
        <div className="dform-topbar">
          <Link href="/contributor" className="dform-back">
            <ArrowLeft className="h-4 w-4" /> Back to Contributors
          </Link>
          <span className="dform-code-pill">
            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">/contributor/form/{form.slug}</span>
          </span>
        </div>

        {/* Main Unified Form Sheet — 1:1 with reference .tc-st & preview modal */}
        <div className="dform-sheet">
          <div className="dform-sheet-body">
            <span className="dform-eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              {form.badgeLabel || "DIUSync Form"}
              {form.status === "draft" && (
                <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                  ADMIN DRAFT PREVIEW
                </span>
              )}
            </span>
            <h1 className="dform-title">{form.title}</h1>
            {form.description && <p className="dform-desc">{form.description}</p>}

            <div className="dform-meta-row">
              <span>
                <span className="text-[var(--err)] font-bold">*</span> Indicates required question
              </span>
              {form.showProgressBar && (
                <span className="whitespace-nowrap text-xs font-semibold">
                  {progressStats.done}/{progressStats.total} {progressStats.label}
                </span>
              )}
            </div>

            {form.showProgressBar && (
              <div className="dform-progress-track">
                <i
                  className="dform-progress-fill"
                  style={{ width: `${progressStats.pct}%` }}
                />
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="dform-grid">
          {/* Optional Respondent Email Card + OTP Verification */}
          {form.collectEmail && (() => {
            const cleanEmail = submitterEmail.trim().toLowerCase();
            const isVerified =
              Boolean(form.verifyEmailOtp) &&
              Boolean(verifiedEmailToken) &&
              verifiedEmail === cleanEmail;

            return (
              <div
                id="qcard___email"
                className={`dform-qcard dform-span-full ${errors.__email ? "is-error" : ""}`}
              >
                <label htmlFor="dform_email" className="dform-qtitle">
                  <span>
                    Email Address<span className="dform-req">*</span>
                  </span>
                  {form.verifyEmailOtp && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--bd)] bg-[var(--sub)] px-2.5 py-0.5 text-[11px] font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
                      {isVerified ? "Verified" : "OTP Verification Required"}
                    </span>
                  )}
                </label>
                <p className="dform-qdesc">
                  {form.verifyEmailOtp
                    ? "Enter your active email and verify it with the 6-character code we send to your inbox."
                    : "Collected so DIU Sync maintainers can follow up on your submission."}
                </p>

                <div className="flex flex-nowrap items-center gap-2">
                  <input
                    id="dform_email"
                    type="email"
                    className="dform-input flex-1 min-w-0"
                    placeholder="you@diu.edu.bd or name@gmail.com"
                    value={submitterEmail}
                    disabled={isVerified}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && form.verifyEmailOtp && !isVerified) {
                        e.preventDefault();
                        void handleSendOtp();
                      }
                    }}
                    onChange={(e) => {
                      setSubmitterEmail(e.target.value);
                      setVerifiedEmail("");
                      setVerifiedEmailToken("");
                      setOtpSent(false);
                      setErrors((prev) => {
                        if (!prev.__email) return prev;
                        const next = { ...prev };
                        delete next.__email;
                        return next;
                      });
                    }}
                  />

                  {form.verifyEmailOtp &&
                    (isVerified ? (
                      <button
                        type="button"
                        className="dform-btn-ghost"
                        onClick={() => {
                          setVerifiedEmail("");
                          setVerifiedEmailToken("");
                          setOtpSent(false);
                          setOtpCode("");
                        }}
                      >
                        Change Email
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="dform-btn-primary is-inline shrink-0 whitespace-nowrap"
                        onClick={handleSendOtp}
                        disabled={sendOtpLoading || otpCooldown > 0}
                      >
                        {sendOtpLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Mail className="h-4 w-4" />
                        )}
                        {otpCooldown > 0
                          ? `Resend (${otpCooldown}s)`
                          : otpSent
                            ? "Resend Code"
                            : "Send Code"}
                      </button>
                    ))}
                </div>

                {form.verifyEmailOtp && !isVerified && otpSent && (
                  <div className="mt-3 flex flex-nowrap items-center gap-2 rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-2.5 sm:p-3">
                    <input
                      type="text"
                      maxLength={6}
                      className="dform-input flex-1 min-w-0 font-mono uppercase tracking-[0.2em] text-center font-bold"
                      placeholder="6-CHAR CODE"
                      value={otpCode}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (otpCode.trim().length === 6) {
                            void handleVerifyOtp();
                          }
                        }
                      }}
                      onChange={(e) =>
                        setOtpCode(e.target.value.toUpperCase().slice(0, 6))
                      }
                    />
                    <button
                      type="button"
                      className="dform-btn-primary is-inline shrink-0 whitespace-nowrap"
                      onClick={handleVerifyOtp}
                      disabled={verifyOtpLoading || otpCode.trim().length !== 6}
                    >
                      {verifyOtpLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Verify Code
                    </button>
                  </div>
                )}

                {isVerified && (
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ok)]">
                    <CheckCircle2 className="h-4 w-4" />
                    {cleanEmail} verified cleanly.
                  </p>
                )}

                {errors.__email && (
                  <div className="dform-err-msg">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.__email}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Questions Stream */}
          {(() => {
            let qCounter = 0;
            return activeQuestions.map((q) => {
              if (q.type === "section") {
                return (
                  <section key={q.id} className="dform-section-card">
                    <h2 className="dform-section-title">{q.title || "Section"}</h2>
                    {q.description && <p className="dform-section-desc">{q.description}</p>}
                  </section>
                );
              }

              qCounter += 1;
              const numLabel = String(qCounter).padStart(2, "0");
              const val = answers[q.id];
              const strVal = typeof val === "string" ? val : "";
              const arrVal = Array.isArray(val) ? val : [];
              const err = errors[q.id];
              const isFullSpan =
                q.type === "paragraph" ||
                ((q.type === "multiple_choice" || q.type === "checkboxes") &&
                  (q.options?.length || 0) > 3);

              return (
                <div
                  key={q.id}
                  id={`qcard_${q.id}`}
                  className={`dform-qcard ${isFullSpan ? "dform-span-full" : ""} ${err ? "is-error" : ""}`}
                >
                  <div className="dform-qtitle">
                    <span>
                      <span className="dform-qnum">{numLabel}</span>
                      {q.title}
                      {q.required && <span className="dform-req">*</span>}
                    </span>
                  </div>
                  {q.description && <p className="dform-qdesc">{q.description}</p>}

                {/* Short Text / Email / URL / Phone / Date / Time */}
                {(q.type === "short_text" ||
                  q.type === "email" ||
                  q.type === "url" ||
                  q.type === "phone" ||
                  q.type === "date" ||
                  q.type === "time") && (
                  <input
                    type={
                      q.type === "email"
                        ? "email"
                        : q.type === "url"
                          ? "url"
                          : q.type === "phone"
                            ? "tel"
                            : q.type === "date"
                              ? "date"
                              : q.type === "time"
                                ? "time"
                                : "text"
                    }
                    className="dform-input"
                    placeholder={
                      q.placeholder ||
                      (q.type === "email"
                        ? "name@example.com"
                        : q.type === "url"
                          ? "https://..."
                          : q.type === "phone"
                            ? "+880 1XXX-XXXXXX"
                            : "Your answer")
                    }
                    value={strVal}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                  />
                )}

                {/* Paragraph */}
                {q.type === "paragraph" && (
                  <textarea
                    className="dform-textarea"
                    placeholder={q.placeholder || "Write your detailed response..."}
                    value={strVal}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                  />
                )}

                {/* Multiple Choice */}
                {q.type === "multiple_choice" && (() => {
                  const disabledSet = new Set(q.disabledOptions || []);
                  const visibleOpts = (q.options || []).filter((opt) => !disabledSet.has(opt));
                  return (
                  <div className="dform-options">
                    {visibleOpts.map((opt, idx) => {
                      const checked = strVal === opt;
                      return (
                        <label
                          key={`${q.id}_opt_${idx}`}
                          className={`dform-option ${checked ? "selected" : ""}`}
                        >
                          <input
                            type="radio"
                            name={`radio_${q.id}`}
                            checked={checked}
                            onChange={() => setAnswer(q.id, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`dform-option flex-wrap ${strVal === OTHER_SENTINEL ? "selected" : ""}`}
                        onClick={() => setAnswer(q.id, OTHER_SENTINEL)}
                      >
                        <input
                          type="radio"
                          name={`radio_${q.id}`}
                          checked={strVal === OTHER_SENTINEL}
                          onChange={() => setAnswer(q.id, OTHER_SENTINEL)}
                        />
                        <span className="shrink-0">Other:</span>
                        <input
                          type="text"
                          className="dform-input flex-1 min-w-[160px]"
                          style={{ minHeight: 34, padding: "5px 10px" }}
                          placeholder="Specify..."
                          value={otherText[q.id] || ""}
                          onFocus={() => setAnswer(q.id, OTHER_SENTINEL)}
                          onChange={(e) => {
                            setAnswer(q.id, OTHER_SENTINEL);
                            setOtherText((prev) => ({ ...prev, [q.id]: e.target.value }));
                          }}
                        />
                      </div>
                    )}

                    {!q.required && strVal && (
                      <button
                        type="button"
                        className="dform-clear-choice"
                        onClick={() => setAnswer(q.id, "")}
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  );
                })()}

                {/* Checkboxes */}
                {q.type === "checkboxes" && (() => {
                  const disabledSet = new Set(q.disabledOptions || []);
                  const visibleOpts = (q.options || []).filter((opt) => !disabledSet.has(opt));
                  return (
                  <div className="dform-options">
                    {visibleOpts.map((opt, idx) => {
                      const checked = arrVal.includes(opt);
                      return (
                        <label
                          key={`${q.id}_chk_${idx}`}
                          className={`dform-option ${checked ? "selected" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCheckboxOption(q.id, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}

                    {q.allowOther && (
                      <div
                        className={`dform-option flex-wrap ${arrVal.includes(OTHER_SENTINEL) ? "selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={arrVal.includes(OTHER_SENTINEL)}
                          onChange={() => toggleCheckboxOption(q.id, OTHER_SENTINEL)}
                        />
                        <span className="shrink-0">Other:</span>
                        <input
                          type="text"
                          className="dform-input flex-1 min-w-[160px]"
                          style={{ minHeight: 34, padding: "5px 10px" }}
                          placeholder="Specify..."
                          value={otherText[q.id] || ""}
                          onChange={(e) => {
                            const txt = e.target.value;
                            setOtherText((prev) => ({ ...prev, [q.id]: txt }));
                            if (txt.trim() && !arrVal.includes(OTHER_SENTINEL)) {
                              setAnswer(q.id, [...arrVal, OTHER_SENTINEL]);
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                  );
                })()}

                {/* Dropdown */}
                {q.type === "dropdown" && (() => {
                  const disabledSet = new Set(q.disabledOptions || []);
                  const visibleOpts = (q.options || []).filter((opt) => !disabledSet.has(opt));
                  return (
                  <select
                    className="dform-select"
                    value={strVal}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                  >
                    <option value="">Choose an option</option>
                    {visibleOpts.map((opt, idx) => (
                      <option key={`${q.id}_dd_${idx}`} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  );
                })()}

                {/* Linear Scale */}
                {q.type === "linear_scale" && (() => {
                  const min = Number(q.scaleMin ?? 1);
                  const max = Math.max(min + 1, Number(q.scaleMax ?? 5));
                  const points: number[] = [];
                  for (let n = min; n <= max; n++) points.push(n);
                  return (
                    <div>
                      <div className="dform-scale-grid">
                        {points.map((pt) => {
                          const active = strVal === String(pt);
                          return (
                            <button
                              key={pt}
                              type="button"
                              className={`dform-scale-btn ${active ? "selected" : ""}`}
                              onClick={() => setAnswer(q.id, String(pt))}
                            >
                              <span className="text-sm font-semibold">{pt}</span>
                            </button>
                          );
                        })}
                      </div>
                      {(q.scaleMinLabel || q.scaleMaxLabel) && (
                        <div className="dform-scale-labels">
                          <span>{q.scaleMinLabel || min}</span>
                          <span>{q.scaleMaxLabel || max}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* File / Image Upload */}
                {q.type === "file_upload" && (
                  <div className="mt-2 space-y-3">
                    <input
                      ref={(el) => {
                        fileInputRefs.current[q.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        void handleImageUpload(q.id, file);
                        e.target.value = "";
                      }}
                    />

                    {strVal ? (
                      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--bd)] bg-[var(--bg)] p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={strVal}
                          alt="Uploaded preview"
                          className="h-16 w-16 rounded-lg object-cover border border-[var(--bd)]"
                        />
                        <div className="flex-1 min-w-[140px]">
                          <p className="text-xs font-semibold text-[var(--fg)]">
                            Image uploaded cleanly
                          </p>
                          <p className="truncate text-[11px] text-[var(--mut)]">{strVal}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="dform-btn-ghost"
                            onClick={() => fileInputRefs.current[q.id]?.click()}
                            disabled={uploadingQId === q.id}
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            className="dform-btn-ghost"
                            onClick={() => setAnswer(q.id, "")}
                            title="Remove upload"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[q.id]?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const dropped = e.dataTransfer.files?.[0] || null;
                          void handleImageUpload(q.id, dropped);
                        }}
                        disabled={uploadingQId === q.id}
                        className="dform-upload"
                      >
                        {uploadingQId === q.id ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Uploading image...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4" />
                            Click or drop photo / image here (max 8 MB)
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {err && (
                  <div className="dform-err-msg">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {err}
                  </div>
                )}
              </div>
              );
            });
          })()}
              </div>

          <div className="dform-submit-bar">
            <div className="dform-submit-meta">
              <button
                type="button"
                className="dform-btn-ghost"
                onClick={handleClearForm}
                disabled={submitting}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear form
              </button>
              {form.showProgressBar && (
                <span className="text-xs text-[var(--mut)] font-semibold">
                  {progressStats.done}/{progressStats.total} {progressStats.label}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="dform-btn-primary"
              disabled={submitting || uploadingQId !== null}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Response
                </>
              )}
            </button>
          </div>
        </form>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
