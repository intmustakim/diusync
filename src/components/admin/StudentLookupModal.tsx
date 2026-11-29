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

  // Student Portal photo sync states
  const [showPhotoSync, setShowPhotoSync] = useState(false);
  const [syncDocCode, setSyncDocCode] = useState("");
  const [syncToken, setSyncToken] = useState("");
  const [syncingPhoto, setSyncingPhoto] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("diu_student_portal_token") || "";
        if (stored) setSyncToken(stored);
      }
    } else {
      setQuery("");
      setStudent(null);
      setErrorInfo(null);
      setHintError(false);
      setShowParents(false);
      setIsAddingAdmin(false);
      setShowPhotoSync(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (student) {
      if (student.studentId === "262-35-588") {
        setSyncDocCode("FILE0000265091");
      }
    }
  }, [student]);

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
      const storedPortalToken =
        typeof window !== "undefined"
          ? localStorage.getItem("diu_student_portal_token") || ""
          : "";
      const headers: Record<string, string> = {};
      if (storedPortalToken) {
        headers["x-diu-portal-token"] = storedPortalToken;
      }

      const res = await fetch(
        `/api/admin/student-lookup?query=${encodeURIComponent(searchVal)}&studentId=${encodeURIComponent(searchVal)}`,
        { headers }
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

  const handleSyncPortalPhoto = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!student || syncingPhoto) return;

    const token = syncToken.trim();
    const docCode = syncDocCode.trim();

    if (!token && !docCode) {
      toast.error("Please provide a Student Portal Bearer token or Document Code (e.g. FILE0000265091)");
      return;
    }

    setSyncingPhoto(true);
    try {
      if (token && typeof window !== "undefined") {
        localStorage.setItem("diu_student_portal_token", token);
      }

      const res = await fetch("/api/admin/student-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "fetch_portal_photo",
          studentId: student.studentId,
          documentCode: docCode || undefined,
          portalToken: token || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.photo) {
        toast.error(json.error || "Could not fetch photo from DIU Student Portal");
        return;
      }

      setStudent((prev) => (prev ? { ...prev, photo: json.photo } : prev));
      setShowPhotoSync(false);
      toast.success("Student photo successfully fetched and saved from DIU Student Portal!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch portal photo");
    } finally {
      setSyncingPhoto(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const b64 = reader.result as string;
      if (b64) {
        setSyncingPhoto(true);
        try {
          const res = await fetch("/api/admin/student-lookup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "save_photo",
              studentId: student.studentId,
              photo: b64,
            }),
          });
          const json = await res.json();
          if (json.success) {
            setStudent((prev) => (prev ? { ...prev, photo: b64 } : prev));
            setShowPhotoSync(false);
            toast.success("Student photo saved successfully!");
          } else {
            toast.error(json.error || "Could not save photo");
          }
        } catch {
          toast.error("Failed to upload photo");
        } finally {
          setSyncingPhoto(false);
        }
      }
    };
    reader.readAsDataURL(file);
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
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                    <span className="slm-av">
                      {student.photo ? (
                        <img src={student.photo} alt={student.name} />
                      ) : (
                        getInitials(student.name)
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPhotoSync((v) => !v)}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "11px",
                        color: "var(--acc, #3b82f6)",
                        cursor: "pointer",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "2px 6px",
                        borderRadius: "6px",
                      }}
                      title="Fetch student portrait from DIU Student Portal"
                    >
                      <svg className="i" style={{ width: "12px", height: "12px" }} viewBox="0 0 24 24">
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 21h5v-5" />
                      </svg>
                      {student.photo ? "Update portal photo" : "Sync portal photo"}
                    </button>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3>{student.name}</h3>
                    <div className="slm-chips">
                      {student.batch && (
                        <span className="slm-chip b">Batch {student.batch}</span>
                      )}
                      {student.shift && (
                        <span className="slm-chip">{student.shift.toUpperCase()}</span>
                      )}
                    </div>
                    <div className="slm-sid">ID: {student.studentId}</div>
                  </div>
                </div>

                {showPhotoSync && (
                  <div className="slm-photo-sync">
                    <h4>
                      <svg className="i" style={{ width: "15px", height: "15px" }} viewBox="0 0 24 24">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <path d="m21 15-5-5L5 21" />
                      </svg>
                      DIU Student Portal Photo Sync
                    </h4>
                    <p>
                      Fetches official portrait from <code>gateway7.diu.edu.bd/api/student/portal/student/document/find</code> using your portal token or document code.
                    </p>
                    <div className="fields">
                      <input
                        type="text"
                        placeholder="Document Code, e.g. FILE0000265091"
                        value={syncDocCode}
                        onChange={(e) => setSyncDocCode(e.target.value)}
                      />
                      <input
                        type="password"
                        placeholder="Student Portal Bearer token (from browser DevTools or localStorage)"
                        value={syncToken}
                        onChange={(e) => setSyncToken(e.target.value)}
                      />
                    </div>
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn-sm btn-primary"
                        onClick={handleSyncPortalPhoto}
                        disabled={syncingPhoto}
                      >
                        {syncingPhoto ? "Fetching..." : "Fetch from Portal"}
                      </button>
                      <button
                        type="button"
                        className="btn-sm btn-secondary"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={syncingPhoto}
                      >
                        Upload Photo.jpg
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        onChange={handleFileUpload}
                      />
                      <button
                        type="button"
                        className="btn-sm btn-secondary"
                        onClick={() => setShowPhotoSync(false)}
                      >
                        Cancel
                      </button>
                    </div>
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
