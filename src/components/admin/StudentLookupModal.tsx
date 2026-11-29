"use client";

import React, { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import "./student-lookup-modal.css";

interface StudentLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrefillAdmin?: (data: { name: string; email: string; dept: string }) => void;
}

export interface StudentLookupData {
  studentId: string;
  name: string;
  email: string;
  phone: string;
  bloodGroup?: string;
  birthDate?: string;
  batch?: string | number;
  semesterId?: string;
  shift?: string;
  department: {
    id?: string;
    name: string;
    code: string;
  };
  program: {
    id?: string;
    name: string;
    shortName: string;
  };
  faculty: {
    id?: string;
    name: string;
    shortName: string;
  };
  parents: {
    fatherName?: string;
    fatherPhone?: string;
    motherName?: string;
    motherPhone?: string;
  };
  guardian?: {
    name?: string;
    phone?: string;
  };
  address: {
    present?: string;
    permanent?: string;
  };
  photo?: string | null;
}

function getInitials(name: string): string {
  if (!name) return "U";
  return (
    name
      .replace(/^(mr|ms|mrs|dr|md)\.?\s+/i, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
}

function isPhone(v: string): boolean {
  const digits = v.replace(/\D/g, "");
  return (
    (digits.length === 11 && digits.startsWith("01")) ||
    (digits.length === 13 && digits.startsWith("8801")) ||
    (digits.length === 10 && digits.startsWith("1"))
  );
}

function isStudentId(v: string): boolean {
  const trimmed = v.trim();
  if (/^\d{2,3}-\d{2}-\d{3,5}$/.test(trimmed)) return true;
  const d = trimmed.replace(/[\s-]/g, "");
  return /^\d{7,10}$/.test(d);
}

function validQuery(v: string): boolean {
  return isPhone(v) || isStudentId(v);
}

function fmtQuery(v: string): string {
  const raw = v.trim();
  if (isPhone(raw)) {
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("880") && digits.length >= 13) digits = digits.slice(2);
    else if (digits.length === 10 && digits.startsWith("1")) digits = "0" + digits;
    return digits;
  }
  const d = raw.replace(/[\s-]/g, "");
  return d.length >= 6 && d.length <= 10
    ? d.replace(/^(\d{3})(\d{2})(\d+)$/, "$1-$2-$3")
    : raw;
}

export default function StudentLookupModal({
  isOpen,
  onClose,
  onPrefillAdmin,
}: StudentLookupModalProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [student, setStudent] = useState<StudentLookupData | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ title: string; desc: string } | null>(null);
  const [hintError, setHintError] = useState(false);
  const [showParents, setShowParents] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [showPhotoSync, setShowPhotoSync] = useState(false);
  const [photoSyncTab, setPhotoSyncTab] = useState<"file" | "portal">("file");
  const [portalTokenInput, setPortalTokenInput] = useState("");
  const [docCodeInput, setDocCodeInput] = useState("");
  const [syncingPhoto, setSyncingPhoto] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
    } else {
      setQuery("");
      setStudent(null);
      setErrorInfo(null);
      setHintError(false);
      setShowParents(false);
      setIsAddingAdmin(false);
      setShowPhotoSync(false);
      setPortalTokenInput("");
      setDocCodeInput("");
      setSyncingPhoto(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = (text: string, label: string, keyId: string) => {
    if (!text) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedKey(keyId);
        toast.success(`${label} copied`);
        setTimeout(() => setCopiedKey(null), 1200);
      })
      .catch(() => {
        toast.error("Could not copy");
      });
  };

  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file must be under 5MB");
      return;
    }

    setSyncingPhoto(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const res = await fetch("/api/admin/student-lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "updatePhoto",
            studentId: student.studentId,
            photo: base64,
          }),
        });
        const json = await res.json();
        if (json.success && json.photoUrl) {
          setStudent((prev) => (prev ? { ...prev, photo: json.photoUrl } : null));
          toast.success("Student photo updated successfully!");
          setShowPhotoSync(false);
        } else {
          toast.error(json.error || "Failed to save photo");
        }
      } catch {
        toast.error("Could not upload photo. Try again.");
      } finally {
        setSyncingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePortalPhotoSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || (!docCodeInput.trim() && !portalTokenInput.trim())) {
      toast.error("Please enter Student Portal document code or token");
      return;
    }

    setSyncingPhoto(true);
    try {
      const res = await fetch("/api/admin/student-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updatePhoto",
          studentId: student.studentId,
          docCode: docCodeInput.trim() || undefined,
          portalToken: portalTokenInput.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (json.success && json.photoUrl) {
        setStudent((prev) => (prev ? { ...prev, photo: json.photoUrl } : null));
        toast.success("Fetched photo from Student Portal successfully!");
        setShowPhotoSync(false);
      } else {
        toast.error(json.error || "Failed to fetch from Student Portal");
      }
    } catch {
      toast.error("Could not reach Student Portal. Please verify credentials.");
    } finally {
      setSyncingPhoto(false);
    }
  };

  const handleSearch = async (e?: React.FormEvent, retryId?: string) => {
    if (e) e.preventDefault();
    if (loading) return;

    const raw = (retryId || query).trim();
    if (!validQuery(raw)) {
      setHintError(true);
      inputRef.current?.focus();
      return;
    }

    setHintError(false);
    const searchVal = fmtQuery(raw);
    setQuery(searchVal);
    setLoading(true);
    setErrorInfo(null);
    setStudent(null);
    setShowParents(false);

    try {
      const res = await fetch(
        `/api/admin/student-lookup?query=${encodeURIComponent(searchVal)}&studentId=${encodeURIComponent(searchVal)}`
      );
      const json = await res.json();

      if (!res.ok || !json.success || !json.data) {
        setErrorInfo({
          title: "No record found",
          desc:
            json.error ||
            `We could not find student for "${searchVal}". Check the ID or phone number and try again.`,
        });
        return;
      }

      setStudent(json.data);
      toast.success(`Found record for ${json.data.name}`);
    } catch {
      setErrorInfo({
        title: "Lookup failed",
        desc: "Could not reach the DIU system. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setStudent(null);
    setErrorInfo(null);
    setHintError(false);
    setShowParents(false);
    inputRef.current?.focus();
  };

  const copyFullProfile = () => {
    if (!student) return;
    const lines = [
      `Name: ${student.name}`,
      `ID: ${student.studentId}`,
      `Batch: ${student.batch || "N/A"}${student.shift ? ` (${student.shift})` : ""}`,
      `Program: ${student.program?.name || "N/A"}`,
      `Faculty: ${student.faculty?.name || "N/A"}`,
      `Email: ${student.email || "N/A"}`,
      `Mobile: ${student.phone || "N/A"}`,
      `Blood group: ${student.bloodGroup || "N/A"}`,
      `Birth date: ${student.birthDate || "N/A"}`,
      `Admission: Semester ${student.semesterId || "N/A"}`,
    ];
    if (student.parents?.fatherName) {
      lines.push(`Father: ${student.parents.fatherName} (${student.parents.fatherPhone || "N/A"})`);
    }
    if (student.parents?.motherName) {
      lines.push(`Mother: ${student.parents.motherName} (${student.parents.motherPhone || "N/A"})`);
    }
    if (student.address?.present) {
      lines.push(`Present Address: ${student.address.present}`);
    }
    if (student.address?.permanent) {
      lines.push(`Permanent Address: ${student.address.permanent}`);
    }

    navigator.clipboard
      .writeText(lines.join("\n"))
      .then(() => toast.success("Profile copied (contact and academic details only)"))
      .catch(() => toast.error("Could not copy profile"));
  };

  const handleAddAdmin = () => {
    if (!student || !onPrefillAdmin) return;
    setIsAddingAdmin(true);
    try {
      onPrefillAdmin({
        name: student.name,
        email: student.email,
        dept: student.department?.code || "CSE",
      });
      toast.success(`Opened Add admin for ${student.name}`);
      onClose();
    } catch {
      setIsAddingAdmin(false);
      toast.error("Could not start. Try again.");
    }
  };

  return (
    <>
      {/* Backdrop Scrim */}
      <div className="slm-scrim on" onClick={onClose} aria-hidden="true" />

      {/* Modal Dialog */}
      <section className="slm-modal on" role="dialog" aria-modal="true" aria-labelledby="mt">
        {/* Header */}
        <div className="slm-hd">
          <span className="slm-hi">
            <svg className="i" viewBox="0 0 24 24">
              <path d="M22 10 12 5 2 10l10 5zM6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M22 10v6" />
            </svg>
          </span>
          <div>
            <h2 id="mt">DIU student lookup</h2>
            <p>Search student details, photo and academic profile directly from DIU systems.</p>
          </div>
          <button className="slm-x" onClick={onClose} aria-label="Close">
            <svg className="i" viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search Bar Form */}
        <form className="slm-sr" onSubmit={handleSearch} noValidate>
          <label className={`slm-sf ${hintError ? "er" : ""} ${query ? "has" : ""}`}>
            <svg className="i" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={inputRef}
              className="slm-input"
              type="text"
              autoComplete="off"
              inputMode="text"
              placeholder="Student ID, e.g. 262-35-000 or 017..."
              aria-label="Student ID or phone number"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHintError(false);
              }}
              style={{
                border: "none",
                outline: "none",
                background: "transparent",
                boxShadow: "none",
                padding: 0,
              }}
            />
            <button type="button" onClick={handleClear} aria-label="Clear">
              <svg className="i" style={{ width: 16, height: 16 }} viewBox="0 0 24 24">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </label>
          <button className="slm-btn p" type="submit" disabled={loading}>
            <svg className="i" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        {/* Input Hint / Validation Message */}
        <p className={`slm-hint ${hintError ? "er" : ""}`}>
          {hintError
            ? "Enter a valid student ID (e.g. 262-35-000) or phone number (e.g. 017...)."
            : loading
            ? "Searching DIU systems…"
            : "Enter the full student ID (dashes optional) or registered student phone number."}
        </p>

        {/* Modal Body */}
        <div className="slm-body">
          {/* 1. Loading Skeleton */}
          {loading && (
            <div>
              <div className="slm-sk" style={{ height: 152 }} />
              <div className="slm-g" style={{ marginTop: 12 }}>
                <div className="slm-sk" style={{ height: 76 }} />
                <div className="slm-sk" style={{ height: 76 }} />
                <div className="slm-sk" style={{ height: 76 }} />
                <div className="slm-sk" style={{ height: 76 }} />
              </div>
            </div>
          )}

          {/* 2. Empty State */}
          {!loading && !student && !errorInfo && (
            <div className="slm-empty">
              <span className="ic">
                <svg className="i" viewBox="0 0 24 24">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <b>Look up a student</b>
              <p>Type a student ID or phone number to see the profile, contact details and admission information.</p>
            </div>
          )}

          {/* 3. Error / Not Found State */}
          {!loading && errorInfo && (
            <div className="slm-empty">
              <span className="ic">
                <svg className="i" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              </span>
              <b>{errorInfo.title}</b>
              <p>{errorInfo.desc}</p>
              <button
                className="slm-btn"
                type="button"
                onClick={() => handleSearch(undefined, query)}
              >
                <svg className="i" viewBox="0 0 24 24">
                  <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
                </svg>
                Try again
              </button>
            </div>
          )}

          {/* 4. Found Student Profile */}
          {!loading && student && (
            <div>
              {/* Profile Card */}
              <div className="slm-pf">
                <div className="row">
                  <span className="slm-av" style={{ position: "relative" }}>
                    {student.photo ? (
                      <img src={student.photo} alt={student.name} />
                    ) : (
                      getInitials(student.name)
                    )}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                      <h3>{student.name}</h3>
                      <button
                        type="button"
                        className="slm-chip"
                        style={{
                          cursor: "pointer",
                          border: "none",
                          fontSize: 12,
                          gap: 5,
                          background: student.photo ? "var(--sub)" : "var(--acct, #e6eefc)",
                          color: student.photo ? "var(--fg)" : "var(--acc, #2563eb)",
                          fontWeight: 600,
                        }}
                        onClick={() => setShowPhotoSync((p) => !p)}
                        title={student.photo ? "Update or re-sync student photo" : "Sync photo from Student Portal"}
                      >
                        <svg className="i" style={{ width: 14, height: 14 }} viewBox="0 0 24 24">
                          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                          <circle cx="12" cy="13" r="4" />
                        </svg>
                        {student.photo ? "Change Photo" : "Sync Portal Photo"}
                      </button>
                    </div>
                    <div className="slm-chips">
                      {student.batch && (
                        <span className="slm-chip b">Batch {student.batch}</span>
                      )}
                      {student.shift && (
                        <span className="slm-chip">{student.shift.toUpperCase()}</span>
                      )}
                      {student.photo && (
                        <span
                          className="slm-chip"
                          style={{
                            background: "rgba(16, 185, 129, 0.12)",
                            color: "#10b981",
                            fontWeight: 600,
                            gap: 4,
                          }}
                        >
                          <svg className="i" style={{ width: 12, height: 12 }} viewBox="0 0 24 24">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          DIU Photo
                        </span>
                      )}
                    </div>
                    <div className="slm-sid">ID: {student.studentId}</div>
                  </div>
                </div>

                {/* Collapsible Photo Sync Drawer */}
                {showPhotoSync && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 16,
                      background: "var(--card)",
                      border: "1px solid var(--bd)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>Update Student Photo</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="slm-chip"
                          style={{
                            cursor: "pointer",
                            border: "none",
                            background: photoSyncTab === "file" ? "var(--acc, #2563eb)" : "var(--sub)",
                            color: photoSyncTab === "file" ? "#fff" : "var(--fg)",
                            fontSize: 11.5,
                          }}
                          onClick={() => setPhotoSyncTab("file")}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          className="slm-chip"
                          style={{
                            cursor: "pointer",
                            border: "none",
                            background: photoSyncTab === "portal" ? "var(--acc, #2563eb)" : "var(--sub)",
                            color: photoSyncTab === "portal" ? "#fff" : "var(--fg)",
                            fontSize: 11.5,
                          }}
                          onClick={() => setPhotoSyncTab("portal")}
                        >
                          Student Portal API
                        </button>
                      </div>
                    </div>

                    {photoSyncTab === "file" ? (
                      <div>
                        <p style={{ fontSize: 12, color: "var(--mut)", margin: "0 0 8px" }}>
                          Upload a photo for {student.name}. It will be cached and permanently linked to ID {student.studentId}.
                        </p>
                        <input
                          type="file"
                          ref={fileInputRef}
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={handlePhotoFileUpload}
                        />
                        <button
                          type="button"
                          className="slm-btn p"
                          style={{ height: 38, fontSize: 13, padding: "0 14px", width: "100%" }}
                          disabled={syncingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {syncingPhoto ? "Saving photo..." : "Choose Image File"}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handlePortalPhotoSync} style={{ display: "grid", gap: 8 }}>
                        <p style={{ fontSize: 12, color: "var(--mut)", margin: 0 }}>
                          Fetch photo directly from gateway7.diu.edu.bd using document code or portal token:
                        </p>
                        <input
                          type="text"
                          placeholder="Document Code, e.g. FILE0000265091"
                          value={docCodeInput}
                          onChange={(e) => setDocCodeInput(e.target.value)}
                          style={{
                            height: 38,
                            padding: "0 12px",
                            borderRadius: 10,
                            border: "1px solid var(--bd)",
                            background: "var(--sub)",
                            color: "var(--fg)",
                            fontSize: 13,
                          }}
                        />
                        <input
                          type="password"
                          placeholder="Student Portal Bearer Token"
                          value={portalTokenInput}
                          onChange={(e) => setPortalTokenInput(e.target.value)}
                          style={{
                            height: 38,
                            padding: "0 12px",
                            borderRadius: 10,
                            border: "1px solid var(--bd)",
                            background: "var(--sub)",
                            color: "var(--fg)",
                            fontSize: 13,
                          }}
                        />
                        <button
                          type="submit"
                          className="slm-btn p"
                          style={{ height: 38, fontSize: 13, padding: "0 14px" }}
                          disabled={syncingPhoto || (!docCodeInput.trim() && !portalTokenInput.trim())}
                        >
                          {syncingPhoto ? "Fetching from DIU..." : "Fetch & Sync from Portal"}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div>
                  <div className="slm-prog">
                    {student.program?.name || student.department?.name || "DIU Student"}
                  </div>
                  <div className="slm-fac">
                    {student.faculty?.name || student.department?.name || "Daffodil International University"}
                  </div>
                </div>
              </div>

              {/* Contact Details Grid */}
              <div className="slm-g">
                {/* Official Email */}
                <div className="slm-tl">
                  <span className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-10 6L2 7" />
                    </svg>
                  </span>
                  <div>
                    <small>Official email</small>
                    <b>{student.email || "—"}</b>
                  </div>
                  {student.email && (
                    <button
                      type="button"
                      className={`slm-cp ${copiedKey === "email" ? "ok" : ""}`}
                      onClick={() => handleCopy(student.email, "Official email", "email")}
                      aria-label="Copy Official email"
                    >
                      <svg className="i" viewBox="0 0 24 24">
                        {copiedKey === "email" ? (
                          <path d="M20 6 9 17l-5-5" />
                        ) : (
                          <>
                            <rect x="9" y="9" width="12" height="12" rx="2" />
                            <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                          </>
                        )}
                      </svg>
                    </button>
                  )}
                </div>

                {/* Student Mobile */}
                <div className="slm-tl">
                  <span className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                    </svg>
                  </span>
                  <div>
                    <small>Student mobile</small>
                    <b className="mono">{student.phone || "—"}</b>
                  </div>
                  {student.phone && (
                    <button
                      type="button"
                      className={`slm-cp ${copiedKey === "phone" ? "ok" : ""}`}
                      onClick={() => handleCopy(student.phone, "Student mobile", "phone")}
                      aria-label="Copy Student mobile"
                    >
                      <svg className="i" viewBox="0 0 24 24">
                        {copiedKey === "phone" ? (
                          <path d="M20 6 9 17l-5-5" />
                        ) : (
                          <>
                            <rect x="9" y="9" width="12" height="12" rx="2" />
                            <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                          </>
                        )}
                      </svg>
                    </button>
                  )}
                </div>

                {/* Blood Group */}
                <div className="slm-tl">
                  <span className="ic r">
                    <svg className="i" viewBox="0 0 24 24">
                      <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />
                    </svg>
                  </span>
                  <div>
                    <small>Blood group</small>
                    <b>{student.bloodGroup || "—"}</b>
                  </div>
                </div>

                {/* Birth Date */}
                <div className="slm-tl">
                  <span className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  </span>
                  <div>
                    <small>Birth date</small>
                    <b>{student.birthDate || "—"}</b>
                  </div>
                </div>

                {/* Admission Semester */}
                <div className="slm-tl">
                  <span className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  </span>
                  <div>
                    <small>Admission semester</small>
                    <b>{student.semesterId ? `Semester ${student.semesterId}` : "—"}</b>
                  </div>
                </div>
              </div>

              {/* Parent & Guardian Collapsible Section */}
              <div className={`slm-sn ${showParents ? "open" : ""}`}>
                <div className="slm-snh">
                  <span className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <div>
                    <b>Parent &amp; guardian information</b>
                    <small>
                      {showParents
                        ? "Handle this information with care"
                        : "Hidden until you choose to show it"}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="slm-btn"
                    onClick={() => setShowParents(!showParents)}
                    aria-expanded={showParents}
                  >
                    {showParents ? "Hide" : "Show"}
                  </button>
                </div>

                <div className="slm-snb">
                  <div className="slm-pp">
                    {/* Father */}
                    <div>
                      <small>Father</small>
                      <b>{student.parents?.fatherName || "—"}</b>
                      {student.parents?.fatherPhone && (
                        <span>
                          <svg className="i" style={{ width: 14, height: 14 }} viewBox="0 0 24 24">
                            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                          </svg>
                          {student.parents.fatherPhone}
                          <button
                            type="button"
                            className={`slm-cp ${copiedKey === "fatherPhone" ? "ok" : ""}`}
                            style={{ width: 28, height: 28, marginLeft: 2 }}
                            onClick={() =>
                              handleCopy(
                                student.parents.fatherPhone!,
                                "Father phone",
                                "fatherPhone"
                              )
                            }
                            aria-label="Copy Father phone"
                          >
                            <svg className="i" style={{ width: 14, height: 14 }} viewBox="0 0 24 24">
                              {copiedKey === "fatherPhone" ? (
                                <path d="M20 6 9 17l-5-5" />
                              ) : (
                                <>
                                  <rect x="9" y="9" width="12" height="12" rx="2" />
                                  <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                                </>
                              )}
                            </svg>
                          </button>
                        </span>
                      )}
                    </div>

                    {/* Mother */}
                    <div>
                      <small>Mother</small>
                      <b>{student.parents?.motherName || "—"}</b>
                      {student.parents?.motherPhone && (
                        <span>
                          <svg className="i" style={{ width: 14, height: 14 }} viewBox="0 0 24 24">
                            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                          </svg>
                          {student.parents.motherPhone}
                          <button
                            type="button"
                            className={`slm-cp ${copiedKey === "motherPhone" ? "ok" : ""}`}
                            style={{ width: 28, height: 28, marginLeft: 2 }}
                            onClick={() =>
                              handleCopy(
                                student.parents.motherPhone!,
                                "Mother phone",
                                "motherPhone"
                              )
                            }
                            aria-label="Copy Mother phone"
                          >
                            <svg className="i" style={{ width: 14, height: 14 }} viewBox="0 0 24 24">
                              {copiedKey === "motherPhone" ? (
                                <path d="M20 6 9 17l-5-5" />
                              ) : (
                                <>
                                  <rect x="9" y="9" width="12" height="12" rx="2" />
                                  <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                                </>
                              )}
                            </svg>
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  {(student.address?.present || student.address?.permanent) && (
                    <div className="slm-ad">
                      {student.address.present && (
                        <p>
                          <svg className="i" viewBox="0 0 24 24">
                            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span>
                            <b>Present:</b> {student.address.present}
                          </span>
                        </p>
                      )}
                      {student.address.permanent && (
                        <p>
                          <svg className="i" viewBox="0 0 24 24">
                            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span>
                            <b>Permanent:</b> {student.address.permanent}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="slm-ft">
                <button type="button" className="slm-btn" onClick={copyFullProfile}>
                  <svg className="i" viewBox="0 0 24 24">
                    <rect x="9" y="9" width="12" height="12" rx="2" />
                    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                  </svg>
                  Copy full profile
                </button>
                <span className="sp" />
                {onPrefillAdmin && (
                  <button
                    type="button"
                    className="slm-btn p"
                    onClick={handleAddAdmin}
                    disabled={isAddingAdmin}
                  >
                    <svg className="i" viewBox="0 0 24 24">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M19 8v6M22 11h-6" />
                      <circle cx="9" cy="7" r="4" />
                    </svg>
                    {isAddingAdmin ? "Adding…" : "Add as admin account"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
