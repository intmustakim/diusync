"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  UploadCloud,
  FileCheck,
  FileText,
  Loader2,
  Trash2,
  Mail,
  ShieldCheck,
  Send,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { SafeHandNote } from "@/lib/notes";
import { uploadNoteAction } from "@/app/actions/notes";

interface UploadNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newNote: SafeHandNote) => void;
  defaultDept?: string;
}

const DEPARTMENTS = [
  "SWE",
  "CSE",
  "EEE",
  "CIS",
  "Pharmacy",
  "BBA",
  "English",
  "Civil",
  "Textile",
  "Architecture",
  "General / Other",
];

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export function UploadNoteModal({
  isOpen,
  onClose,
  onSuccess,
  defaultDept = "SWE",
}: UploadNoteModalProps) {
  // Form fields
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState(defaultDept);
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [semester, setSemester] = useState("");
  const [uploaderName, setUploaderName] = useState("");
  const [uploaderStudentId, setUploaderStudentId] = useState("");

  // Verification states
  const [studentEmail, setStudentEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [uploadToken, setUploadToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [countdown, setCountdown] = useState(0);

  // Anti-bot & compliance
  const [honeypot, setHoneypot] = useState("");
  const [academicConfirmed, setAcademicConfirmed] = useState(true);

  // Uploading state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing session verification token from localStorage if valid
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("diusync_verified_student");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.email && parsed.token && parsed.exp && Date.now() < parsed.exp) {
          setIsVerified(true);
          setVerifiedEmail(parsed.email);
          setStudentEmail(parsed.email);
          setUploadToken(parsed.token);
        } else {
          localStorage.removeItem("diusync_verified_student");
        }
      }
    } catch {
      // ignore
    }
  }, [isOpen]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (!isOpen) return null;

  const handleFileSelect = (selectedFile: File) => {
    const ext = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "doc"].includes(ext || "")) {
      toast.error("Only PDF (.pdf) and Word documents (.docx, .doc) are supported.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      toast.error("File size cannot exceed 25 MB.");
      return;
    }

    setFile(selectedFile);
    if (!title) {
      const nameWithoutExt = selectedFile.name.replace(/\.[^/.]+$/, "");
      setTitle(nameWithoutExt);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  // Send OTP to DIU student institutional email
  const handleSendOtp = async () => {
    const email = studentEmail.trim().toLowerCase();
    if (!email) {
      toast.error("Please enter your DIU student email (@diu.edu.bd)");
      return;
    }

    if (!/^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?diu\.edu\.bd$/.test(email)) {
      toast.error("Invalid email domain. Only official @diu.edu.bd emails are permitted.");
      return;
    }

    try {
      setIsSendingOtp(true);
      const res = await fetch("/api/notes/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, _hp_trap: honeypot }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(data.message || "Verification code sent to your DIU email!");
        setOtpSent(true);
        setCountdown(60);
      } else {
        toast.error(data.error || "Failed to send verification code.");
      }
    } catch {
      toast.error("Network error while sending verification code. Please try again.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify OTP code
  const handleVerifyOtp = async () => {
    const email = studentEmail.trim().toLowerCase();
    const cleanOtp = otpCode.trim().toUpperCase();

    if (!cleanOtp || cleanOtp.length !== 6) {
      toast.error("Please enter the complete 6-character code.");
      return;
    }

    try {
      setIsVerifyingOtp(true);
      const res = await fetch("/api/notes/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: cleanOtp }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.uploadToken) {
        toast.success("DIU Student Email verified successfully!");
        setIsVerified(true);
        setVerifiedEmail(data.verifiedEmail || email);
        setUploadToken(data.uploadToken);

        // Save session authorization for 25 minutes
        try {
          localStorage.setItem(
            "diusync_verified_student",
            JSON.stringify({
              email: data.verifiedEmail || email,
              token: data.uploadToken,
              exp: Date.now() + 25 * 60 * 1000,
            })
          );
        } catch {
          // ignore
        }
      } else {
        toast.error(data.error || "Incorrect or expired verification code.");
      }
    } catch {
      toast.error("Network error during verification. Please try again.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isVerified || !uploadToken) {
      toast.error("Please verify your DIU student email (@diu.edu.bd) first.");
      return;
    }

    if (!file) {
      toast.error("Please select a file to upload.");
      return;
    }
    if (!title.trim()) {
      toast.error("Please enter a title for the note.");
      return;
    }
    if (!courseCode.trim()) {
      toast.error("Please provide a course code (e.g. SWE 112).");
      return;
    }

    try {
      setIsUploading(true);
      setUploadStatus("Verifying student credentials & file integrity...");

      // Clean non-ASCII characters from filename
      const cleanFileName = file.name.replace(/[^\x00-\x7F]/g, "_");
      const safeFile = new File([file], cleanFileName, { type: file.type });

      const formData = new FormData();
      formData.append("file", safeFile);
      formData.append("title", title.trim());
      formData.append("department", department);
      formData.append("courseCode", courseCode.trim().toUpperCase());
      formData.append("courseTitle", courseTitle.trim());
      formData.append("semester", semester.trim());
      formData.append("uploaderName", uploaderName.trim() || "DIU Student");
      formData.append("uploaderStudentId", uploaderStudentId.trim());
      formData.append("uploaderEmail", verifiedEmail || studentEmail.trim().toLowerCase());
      formData.append("uploadToken", uploadToken);
      formData.append("_hp_trap", honeypot);

      // Attempt 1: Next.js Server Action
      setUploadStatus("Uploading file to Google Drive cloud...");
      const actionResult = await uploadNoteAction(formData);

      if (actionResult.success && actionResult.note) {
        toast.success("Hand note verified & uploaded to Google Drive successfully!");
        onSuccess(actionResult.note);
        onClose();
        return;
      }

      // If Server Action returned an error, check if fallback to route handler is needed
      if (actionResult.error) {
        setUploadStatus("Finalizing upload via secure proxy...");
        const res = await fetch("/api/notes", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok && data.success && data.note) {
          toast.success("Hand note verified & uploaded to Google Drive successfully!");
          onSuccess(data.note);
          onClose();
          return;
        } else {
          toast.error(data.error || actionResult.error || "Failed to upload file.");
        }
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      toast.error(err.message || "Network error while uploading. Please try again.");
    } finally {
      setIsUploading(false);
      setUploadStatus("");
    }
  };

  const fileExt = file?.name.split(".").pop()?.toUpperCase() || "PDF";
  const fileSizeMb = file ? (file.size / (1024 * 1024)).toFixed(2) : "0";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 my-6 text-[var(--fg)]">
        {/* Anti-bot Honeypot Input (hidden from humans) */}
        <input
          type="text"
          name="_hp_trap"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          style={{
            position: "absolute",
            opacity: 0,
            height: 0,
            width: 0,
            zIndex: -1,
            pointerEvents: "none",
          }}
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--fg)]">Share Hand Note</h3>
              <p className="text-xs text-[var(--muted)]">
                Secure student upload with DIU institutional verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--sub)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1. DIU Student Email Verification Card */}
        <div className="mt-4 p-3.5 rounded-xl border border-[var(--border)] bg-[var(--sub)]/35 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--fg)]">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>DIU Student Verification</span>
            </div>
            {isVerified ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3" />
                Verified Student
              </span>
            ) : (
              <span className="text-[11px] text-amber-500 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Required to upload
              </span>
            )}
          </div>

          {isVerified ? (
            <div className="flex items-center justify-between text-xs bg-[var(--card)] p-2.5 rounded-lg border border-emerald-500/30">
              <div className="flex items-center gap-2 text-[var(--fg)] truncate">
                <Mail className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="font-semibold truncate">{verifiedEmail}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsVerified(false);
                  setUploadToken("");
                  setOtpSent(false);
                  setOtpCode("");
                  localStorage.removeItem("diusync_verified_student");
                }}
                className="text-[11px] text-[var(--muted)] hover:text-destructive underline shrink-0 ml-2"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="email"
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="student_id@diu.edu.bd"
                    disabled={isSendingOtp || isVerifyingOtp}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || !studentEmail.trim() || countdown > 0}
                  className="px-3 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50 shrink-0 flex items-center gap-1.5"
                >
                  {isSendingOtp ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : countdown > 0 ? (
                    `${countdown}s`
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Send Code
                    </>
                  )}
                </button>
              </div>

              {otpSent && (
                <div className="flex gap-2 items-center animate-in fade-in slide-in-from-top-1">
                  <div className="relative flex-1">
                    <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.toUpperCase())}
                      placeholder="6-character code"
                      disabled={isVerifyingOtp}
                      className="w-full pl-9 pr-3 py-2 text-xs font-mono font-bold tracking-widest uppercase rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={isVerifyingOtp || otpCode.trim().length !== 6}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all disabled:opacity-50 shrink-0 flex items-center gap-1.5"
                  >
                    {isVerifyingOtp ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verify
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 mt-3">
          {/* File Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => !file && fileInputRef.current?.click()}
            className={`rounded-xl border transition-all ${
              file
                ? "border-primary/40 bg-primary/5 p-3"
                : "border-dashed border-[var(--border)] hover:border-primary/50 hover:bg-[var(--sub)]/40 p-4 text-center cursor-pointer"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              className="hidden"
            />

            {file ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-[var(--card)] border border-[var(--border)] text-primary shrink-0 shadow-sm">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[var(--fg)] truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--muted)] mt-0.5">
                      <span className="font-semibold text-primary">{fileSizeMb} MB</span>
                      <span>•</span>
                      <span
                        className={`px-1.5 py-0.2 rounded font-bold uppercase text-[10px] ${
                          fileExt === "PDF"
                            ? "bg-rose-500/15 text-rose-500 border border-rose-500/30"
                            : "bg-blue-500/15 text-blue-500 border border-blue-500/30"
                        }`}
                      >
                        {fileExt}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  disabled={isUploading}
                  className="p-1.5 rounded-lg border border-transparent hover:border-destructive/30 hover:bg-destructive/10 text-[var(--muted)] hover:text-destructive transition-colors shrink-0"
                  title="Remove file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <UploadCloud className="h-7 w-7 text-[var(--muted)]/70 mx-auto" />
                <p className="text-xs font-bold text-[var(--fg)]">
                  Click to select file or drag & drop here
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Authentic PDF (.pdf) or Word document (.docx, .doc) up to 25 MB
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
              Note Title <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mathematics I Assignment Chapter 1-3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
            />
          </div>

          {/* Department & Course Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Department <span className="text-destructive">*</span>
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Course Code <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MAT101 or SWE112"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              />
            </div>
          </div>

          {/* Course Name & Semester */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Course Name <span className="text-[var(--muted)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Mathematics I"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Semester <span className="text-[var(--muted)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Fall 2026"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              />
            </div>
          </div>

          {/* Uploader Name & Student ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Your Display Name
              </label>
              <input
                type="text"
                placeholder="e.g. Mustakim Nur Salin"
                value={uploaderName}
                onChange={(e) => setUploaderName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--fg)] block mb-1">
                Student ID <span className="text-[var(--muted)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 262-35-588"
                value={uploaderStudentId}
                onChange={(e) => setUploaderStudentId(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-colors"
              />
            </div>
          </div>

          {/* Academic Material Confirmation */}
          <label className="flex items-start gap-2 pt-1 text-[11px] text-[var(--muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={academicConfirmed}
              onChange={(e) => setAcademicConfirmed(e.target.checked)}
              className="mt-0.5 rounded border-[var(--border)] text-primary focus:ring-primary"
            />
            <span>
              I confirm that this document is genuine academic course material for DIU students.
            </span>
          </label>

          {/* Upload Progress Indicator */}
          {isUploading && (
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-primary">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {uploadStatus || "Uploading to Google Drive cloud..."}
                </span>
              </div>
              <div className="w-full bg-primary/20 rounded-full h-1.5 overflow-hidden">
                <div className="bg-primary h-full w-full animate-pulse" />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border)] hover:bg-[var(--sub)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isUploading ||
                !file ||
                !title.trim() ||
                !isVerified ||
                !academicConfirmed
              }
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md hover:shadow-lg active:scale-95"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  Share File
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
