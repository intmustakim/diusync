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
  "BBA",
  "NFE",
  "ENG",
  "AGS",
  "BPH",
  "MCT",
  "JMC",
  "CIS",
  "THM",
  "Pharmacy",
  "Law",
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

        // Save persistent session authorization (1 year) so user doesn't have to verify repeatedly
        try {
          localStorage.setItem(
            "diusync_verified_student",
            JSON.stringify({
              email: data.verifiedEmail || email,
              token: data.uploadToken,
              exp: Date.now() + 365 * 24 * 60 * 60 * 1000,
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

      setUploadStatus("Uploading file to Google Drive cloud...");
      const res = await fetch("/api/notes", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.note) {
        toast.success("Hand note verified & uploaded to Google Drive successfully!");
        onSuccess(data.note);
        onClose();
        return;
      } else {
        if (res.status === 403) {
          try {
            localStorage.removeItem("diusync_verified_student");
          } catch {}
          setIsVerified(false);
          setUploadToken("");
        }
        toast.error(data.error || `Failed to upload file (${res.status}).`);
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

  const fieldCls =
    "w-full h-[46px] px-3.5 text-[14px] rounded-[12px] border border-[var(--fbd)] bg-[var(--fld)] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--fg)] focus:ring-2 focus:ring-[var(--fg)]/10 transition-all";
  const labelCls = "text-[12.5px] font-semibold text-[var(--fg)] block mb-1.5";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-[540px] rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.45)] animate-in fade-in zoom-in-95 my-6 text-[var(--fg)]">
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
        <div className="flex items-center justify-between pb-4 border-b border-[var(--bd)]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center text-[var(--fg)] shrink-0">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h3
                className="text-[19px] font-extrabold tracking-[-0.03em] text-[var(--fg)] leading-tight"
                style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
              >
                Share Hand Note
              </h3>
              <p className="text-[13px] text-[var(--mut)] mt-0.5">
                Secure student upload with DIU institutional verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label="Close modal"
            className="w-9 h-9 rounded-[10px] border border-[var(--bd)] bg-[var(--card)] hover:border-[var(--mut)] text-[var(--mut)] hover:text-[var(--fg)] flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1. DIU Student Email Verification Card */}
        <div className="mt-4 p-4 rounded-[16px] border border-[var(--bd)] bg-[var(--sub)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[var(--fg)]">
              <ShieldCheck className="w-4 h-4 text-[#1f9d55]" />
              <span>DIU Student Verification</span>
            </div>
            {isVerified ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1f9d55]/15 text-[#1f9d55] border border-[#1f9d55]/30 text-[11.5px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified Student
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-500 border border-amber-500/25 text-[11.5px] font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                Required to upload
              </span>
            )}
          </div>

          {isVerified ? (
            <div className="flex items-center justify-between text-[13px] bg-[var(--card)] px-3.5 h-[44px] rounded-[12px] border border-[#1f9d55]/35">
              <div className="flex items-center gap-2.5 text-[var(--fg)] truncate">
                <Mail className="w-4 h-4 text-[#1f9d55] shrink-0" />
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
                className="text-[12px] font-semibold text-[var(--mut)] hover:text-rose-500 underline underline-offset-2 shrink-0 ml-3 cursor-pointer"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1 flex items-center h-[46px] px-3.5 rounded-[12px] border border-[var(--fbd)] bg-[var(--card)] focus-within:border-[var(--fg)] focus-within:ring-2 focus-within:ring-[var(--fg)]/10 transition-all">
                  <Mail className="w-4 h-4 text-[var(--mut)] shrink-0 mr-2.5" />
                  <input
                    type="email"
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="student_id@diu.edu.bd"
                    disabled={isSendingOtp || isVerifyingOtp}
                    className="w-full bg-transparent text-[14px] text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || !studentEmail.trim() || countdown > 0}
                  className="h-[46px] px-4 text-[13.5px] font-semibold rounded-[12px] bg-[var(--pri)] text-[var(--onpri)] hover:opacity-90 transition-all disabled:opacity-45 shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  {isSendingOtp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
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
                  <div className="relative flex-1 flex items-center h-[46px] px-3.5 rounded-[12px] border border-[var(--fbd)] bg-[var(--card)] focus-within:border-[var(--fg)] focus-within:ring-2 focus-within:ring-[var(--fg)]/10 transition-all">
                    <KeyRound className="w-4 h-4 text-[var(--mut)] shrink-0 mr-2.5" />
                    <input
                      type="text"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.toUpperCase())}
                      placeholder="6-character code"
                      disabled={isVerifyingOtp}
                      className="w-full bg-transparent text-[14px] font-mono font-bold tracking-widest uppercase text-[var(--fg)] placeholder:text-[var(--mut)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    disabled={isVerifyingOtp || otpCode.trim().length !== 6}
                    className="h-[46px] px-5 text-[13.5px] font-semibold rounded-[12px] bg-[#1f9d55] text-white hover:opacity-90 transition-all disabled:opacity-45 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isVerifyingOtp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        Verify
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 mt-4">
          {/* File Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => !file && fileInputRef.current?.click()}
            className={`rounded-[16px] border transition-all ${
              file
                ? "border-[var(--fg)] bg-[var(--sub)] p-3.5"
                : "border-[1.5px] border-dashed border-[var(--fbd)] bg-[var(--fld)] hover:border-[var(--fg)] p-5 text-center cursor-pointer"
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
                  <div className="w-10 h-10 rounded-[10px] bg-[var(--card)] border border-[var(--bd)] flex items-center justify-center text-[var(--fg)] shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-[var(--fg)] truncate">
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 text-[12px] text-[var(--mut)] mt-0.5">
                      <span className="font-semibold text-[var(--fg)]">{fileSizeMb} MB</span>
                      <span>·</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-[6px] font-bold uppercase text-[10.5px] ${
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
                  className="w-9 h-9 rounded-[10px] border border-[var(--bd)] bg-[var(--card)] hover:border-rose-500/40 hover:text-rose-500 text-[var(--mut)] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  title="Remove file"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="w-10 h-10 rounded-[12px] bg-[var(--card)] border border-[var(--bd)] flex items-center justify-center mx-auto text-[var(--mut)]">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <p className="text-[13.5px] font-bold text-[var(--fg)]">
                  Click to select file or drag & drop here
                </p>
                <p className="text-[12px] text-[var(--mut)]">
                  Authentic PDF (.pdf) or Word document (.docx, .doc) up to 25 MB
                </p>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className={labelCls}>
              Note Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mathematics I Assignment Chapter 1-3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldCls}
            />
          </div>

          {/* Department & Course Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Department <span className="text-rose-500">*</span>
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={fieldCls}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>
                Course Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MAT101 or SWE112"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                className={fieldCls}
              />
            </div>
          </div>

          {/* Course Name & Semester */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>
                Course Name <span className="text-[var(--mut)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Mathematics I"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Semester <span className="text-[var(--mut)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Fall 2026"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className={fieldCls}
              />
            </div>
          </div>

          {/* Uploader Name & Student ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Your Display Name</label>
              <input
                type="text"
                placeholder="e.g. Mustakim Nur Salin"
                value={uploaderName}
                onChange={(e) => setUploaderName(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                Student ID <span className="text-[var(--mut)] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 262-35-588"
                value={uploaderStudentId}
                onChange={(e) => setUploaderStudentId(e.target.value)}
                className={fieldCls}
              />
            </div>
          </div>

          {/* Academic Material Confirmation */}
          <label className="flex items-start gap-2.5 pt-1 text-[12.5px] text-[var(--mut)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={academicConfirmed}
              onChange={(e) => setAcademicConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-[var(--fbd)] accent-[var(--pri)]"
            />
            <span>
              I confirm that this document is genuine academic course material for DIU students.
            </span>
          </label>

          {/* Upload Progress Indicator */}
          {isUploading && (
            <div className="p-3.5 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)] space-y-2">
              <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--fg)]">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {uploadStatus || "Uploading to Google Drive cloud..."}
                </span>
              </div>
              <div className="w-full bg-[var(--bd)] rounded-full h-1.5 overflow-hidden">
                <div className="bg-[var(--pri)] h-full w-full animate-pulse" />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[var(--bd)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="h-[44px] px-5 text-[14px] font-semibold rounded-[12px] border border-[var(--bd)] bg-[var(--card)] hover:border-[var(--mut)] text-[var(--fg)] transition-colors cursor-pointer disabled:opacity-50"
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
              className="inline-flex items-center justify-center gap-2 h-[44px] px-6 text-[14px] font-semibold rounded-[12px] bg-[var(--pri)] text-[var(--onpri)] hover:opacity-90 transition-all disabled:opacity-45 cursor-pointer"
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
