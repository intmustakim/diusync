"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { onValue, ref } from "firebase/database";
import { db, firebaseConfig } from "@/lib/firebase";
import { useActiveVersionId, useDepartments, useDirectory } from "@/lib/db";
import { SiteFooter } from "@/components/SiteFooter";
import "./cr-info.css";

interface CrEntry {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  telegram: string;
  facebookId: string;
  photo: string;
  department: string;
  batch: string;
  section: string;
  studentId: string;
  verified: boolean;
}

const PAGE_SIZE = 12;

const DEPT_COLORS: Record<string, string> = {
  SWE: "#2563eb",
  CSE: "#7c3aed",
  EEE: "#d97706",
  BBA: "#16a34a",
  CIS: "#0d9488",
  THM: "#db2777",
  ENG: "#ea580c",
  "F-B": "#0891b2",
};

function getDeptColor(dept: string): string {
  return DEPT_COLORS[dept.toUpperCase()] || "#64748b";
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "CR";
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function cleanPhone(raw: string): string {
  return raw.replace(/[^\d+]/g, "");
}

function formatBdDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

function buildWhatsAppHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://wa.me/${formatBdDigits(trimmed)}`;
}

function isPhoneLike(raw: string): boolean {
  return /^\+?[\d\s()-]{6,}$/.test(raw.trim());
}

function formatTelegramDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (isPhoneLike(trimmed)) return trimmed;
  const cleaned = trimmed
    .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, "")
    .replace(/^@/, "");
  return cleaned ? `@${cleaned}` : "Telegram";
}

function buildTelegramHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (isPhoneLike(trimmed)) {
    return `https://t.me/+${formatBdDigits(trimmed)}`;
  }
  const username = trimmed
    .replace(/^@/, "")
    .replace(/^(t\.me|telegram\.me)\//i, "");
  return `https://t.me/${username}`;
}

function buildFacebookHref(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://www.facebook.com/${trimmed.replace(/^\/+/, "")}`;
}

type IconName =
  | "ld1"
  | "search"
  | "chev"
  | "vf1"
  | "arr"
  | "x1"
  | "cap"
  | "ph1"
  | "ml1"
  | "id1"
  | "wa1"
  | "tg1"
  | "fb1";

function CrIcon({ name, className = "i" }: { name: IconName; className?: string }) {
  switch (name) {
    case "ld1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
          <circle cx="9" cy="7" r="4" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case "chev":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "vf1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" />
        </svg>
      );
    case "arr":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "x1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case "cap":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "ph1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
        </svg>
      );
    case "ml1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
      );
    case "id1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <circle cx="8" cy="11" r="2.5" />
          <path d="M13 9h5M13 13h5M5 17c.5-1.6 1.7-2.5 3-2.5s2.5.9 3 2.5" />
        </svg>
      );
    case "wa1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5.2A8.5 8.5 0 1 1 21 11.5z" />
        </svg>
      );
    case "tg1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />
        </svg>
      );
    case "fb1":
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
  }
}

function CrAvatar({
  name,
  photo,
  dept,
}: {
  name: string;
  photo: string;
  dept: string;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className="cd-av"
      style={{ "--dc": getDeptColor(dept) } as React.CSSProperties}
    >
      {getInitials(name)}
      {photo && !imgError && (
        <img
          src={photo}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      )}
    </div>
  );
}

function normalizeCrRecords(rawObj: Record<string, unknown> | null): CrEntry[] {
  if (!rawObj) return [];
  const items: CrEntry[] = [];

  for (const [key, val] of Object.entries(rawObj)) {
    if (!val || typeof val !== "object") continue;
    const raw = val as Record<string, unknown>;
    if (String(raw.status ?? "").toLowerCase() !== "approved") continue;

    const name = String(raw.userName ?? raw.name ?? "").trim() || "Unknown CR";
    const email = String(raw.userEmail ?? raw.email ?? "").trim();
    const phone = String(raw.personalPhone ?? raw.phone ?? "").trim();
    const whatsapp = String(raw.personalWhatsapp ?? raw.whatsapp ?? "").trim();
    const telegram = String(raw.telegram ?? raw.telegramUsername ?? "").trim();
    const facebookId = String(raw.facebookId ?? raw.facebook ?? "").trim();
    const photo = String(raw.photoURL ?? raw.userPhoto ?? raw.photo ?? "").trim();
    const department =
      String(raw.department ?? "SWE").trim().toUpperCase() || "SWE";
    const batch = String(raw.batch ?? "").trim();
    const section = String(raw.section ?? "").trim().toUpperCase();
    const studentId = String(raw.studentId ?? raw.idNumber ?? "").trim();

    items.push({
      id: key,
      name,
      email,
      phone,
      whatsapp,
      telegram,
      facebookId,
      photo,
      department,
      batch,
      section,
      studentId,
      verified: true,
    });
  }

  return items;
}

export default function CrInfoPage() {
  const [crs, setCrs] = useState<CrEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [shownByBatch, setShownByBatch] = useState<Record<string, number>>({});

  const [selectedCr, setSelectedCr] = useState<CrEntry | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { departments } = useDepartments();
  const activeDeptSlug = useMemo(() => {
    if (!deptFilter) {
      return departments[0]?.id?.toLowerCase() || "swe";
    }
    const found = departments.find(
      (d) =>
        (d.shortName || d.id).toUpperCase() === deptFilter.toUpperCase() ||
        d.id.toUpperCase() === deptFilter.toUpperCase(),
    );
    return found?.id?.toLowerCase() || deptFilter.toLowerCase();
  }, [deptFilter, departments]);

  const { versionId } = useActiveVersionId(activeDeptSlug);
  const { directory } = useDirectory(versionId);

  useEffect(() => {
    let settled = false;
    let unsub: (() => void) | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    setLoading(true);
    setError(null);

    const fetchRestFallback = async () => {
      try {
        const dbUrl = firebaseConfig.databaseURL?.replace(/\/+$/, "");
        if (!dbUrl) {
          if (!settled) {
            settled = true;
            setError("Database URL is not configured.");
            setLoading(false);
          }
          return;
        }
        const res = await fetch(`${dbUrl}/crRequests.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as Record<string, unknown> | null;
        if (!settled) {
          settled = true;
          setCrs(normalizeCrRecords(json));
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!settled) {
          settled = true;
          setError(err instanceof Error ? err.message : "Failed to load CR directory.");
          setLoading(false);
        }
      }
    };

    try {
      const crRef = ref(db, "crRequests");
      unsub = onValue(
        crRef,
        (snap) => {
          settled = true;
          if (fallbackTimer) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
          const raw = snap.val() as Record<string, unknown> | null;
          setCrs(normalizeCrRecords(raw));
          setError(null);
          setLoading(false);
        },
        (err) => {
          if (!settled) {
            setError(err.message || "Unable to connect to live directory.");
            void fetchRestFallback();
          }
        },
      );

      fallbackTimer = setTimeout(() => {
        if (!settled) {
          void fetchRestFallback();
        }
      }, 1500);
    } catch (err) {
      void fetchRestFallback();
      setError(err instanceof Error ? err.message : "Failed to initialize directory.");
    }

    return () => {
      if (unsub) unsub();
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, [retryTick]);

  // Escape key & scroll lock for contact modal
  useEffect(() => {
    if (!selectedCr) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedCr(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCr]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  }, []);

  const copyText = useCallback(
    (value: string, label: string) => {
      if (!value) return;
      try {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(value);
        }
      } catch {
        // Clipboard permission unavailable; still surface feedback cleanly
      }
      showToast(`${label} copied`);
    },
    [showToast],
  );

  // Build department filter options from live departments + CR data
  const deptOptions = useMemo(() => {
    const map = new Map<string, { value: string; label: string }>();
    for (const d of departments) {
      const code = (d.shortName || d.id).toUpperCase();
      if (!map.has(code)) {
        map.set(code, {
          value: code,
          label: code,
        });
      }
    }
    for (const cr of crs) {
      if (cr.department && !map.has(cr.department)) {
        map.set(cr.department, { value: cr.department, label: cr.department });
      }
    }
    return Array.from(map.values());
  }, [crs, departments]);

  // Ascending batch options
  const batchOptions = useMemo(() => {
    const set = new Set<string>();
    for (const cr of crs) {
      if (deptFilter && cr.department !== deptFilter) continue;
      if (cr.batch) set.add(cr.batch);
    }
    if (deptFilter) {
      for (const b of Object.keys(directory)) {
        if (b) set.add(b);
      }
    }
    return Array.from(set).sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [crs, deptFilter, directory]);

  // Section options scoped by selected dept & batch
  const sectionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const cr of crs) {
      if (deptFilter && cr.department !== deptFilter) continue;
      if (batchFilter && cr.batch !== batchFilter) continue;
      if (cr.section) set.add(cr.section);
    }
    if (deptFilter && batchFilter && directory[batchFilter]) {
      for (const sec of directory[batchFilter]) {
        if (sec) set.add(sec.toUpperCase());
      }
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
    );
  }, [crs, deptFilter, batchFilter, directory]);

  const filteredCrs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return crs.filter((cr) => {
      if (deptFilter && cr.department !== deptFilter) return false;
      if (batchFilter && cr.batch !== batchFilter) return false;
      if (sectionFilter && cr.section !== sectionFilter) return false;
      if (needle) {
        const hay = `${cr.name} ${cr.studentId} ${cr.department} ${cr.batch} ${cr.section} ${cr.batch}-${cr.section}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [crs, deptFilter, batchFilter, sectionFilter, query]);

  // Group filtered CRs by batch in ascending order (40, 41, ..., 49)
  const groupedBatches = useMemo(() => {
    const map = new Map<string, CrEntry[]>();
    for (const cr of filteredCrs) {
      const key = cr.batch || "Other";
      const list = map.get(key);
      if (list) list.push(cr);
      else map.set(key, [cr]);
    }

    const keys = Array.from(map.keys()).sort((a, b) => {
      if (a === "Other") return 1;
      if (b === "Other") return -1;
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
      return a.localeCompare(b, undefined, { numeric: true });
    });

    return keys.map((batchKey) => {
      const members = (map.get(batchKey) ?? []).slice().sort((a, b) => {
        const secCmp = a.section.localeCompare(b.section, undefined, {
          numeric: true,
          sensitivity: "base",
        });
        if (secCmp !== 0) return secCmp;
        return a.name.localeCompare(b.name);
      });
      return {
        batchKey,
        title: batchKey === "Other" ? "Other" : `Batch ${batchKey}`,
        members,
      };
    });
  }, [filteredCrs]);

  const handleDeptChange = (value: string) => {
    setDeptFilter(value);
    setBatchFilter("");
    setSectionFilter("");
    setShownByBatch({});
  };

  const handleBatchChange = (value: string) => {
    setBatchFilter(value);
    setSectionFilter("");
    setShownByBatch({});
  };

  const handleSectionChange = (value: string) => {
    setSectionFilter(value);
    setShownByBatch({});
  };

  const modalRoleBadge = selectedCr
    ? `${selectedCr.department}${
        selectedCr.batch
          ? ` · CR of ${selectedCr.batch}${selectedCr.section ? `-${selectedCr.section}` : ""}`
          : selectedCr.section
            ? ` · CR of ${selectedCr.section}`
            : " · Class Representative"
      }`
    : "";

  const effectiveWhatsapp = selectedCr ? selectedCr.whatsapp || selectedCr.phone : "";
  const effectiveTelegram = selectedCr ? selectedCr.telegram || selectedCr.phone : "";

  return (
    <>
      <main className="cr-directory-page">
        <div className="w">
          <div className="cd-h">
            <div className="cd-ey">
              <CrIcon name="ld1" />
              <span>Class leadership</span>
            </div>
            <h1>
              Class <mark>representatives</mark>
            </h1>
            <p className="cd-ld">
              Direct contact directory for academic CRs across departments, batches and sections.
            </p>
          </div>
        </div>

        <div className="w cd-ct">
          <label className="cd-sf">
            <CrIcon name="search" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search CR name or section"
              aria-label="Search CR"
            />
          </label>
          <div className="cd-fl">
            <div>
              <label htmlFor="cd-dept">Department</label>
              <div className="cd-sel">
                <select
                  id="cd-dept"
                  value={deptFilter}
                  onChange={(e) => handleDeptChange(e.target.value)}
                >
                  <option value="">All departments</option>
                  {deptOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <CrIcon name="chev" />
              </div>
            </div>
            <div>
              <label htmlFor="cd-batch">Batch</label>
              <div className="cd-sel">
                <select
                  id="cd-batch"
                  value={batchFilter}
                  onChange={(e) => handleBatchChange(e.target.value)}
                >
                  <option value="">All batches</option>
                  {batchOptions.map((b) => (
                    <option key={b} value={b}>
                      Batch {b}
                    </option>
                  ))}
                </select>
                <CrIcon name="chev" />
              </div>
            </div>
            <div>
              <label htmlFor="cd-sec">Section</label>
              <div className="cd-sel">
                <select
                  id="cd-sec"
                  value={sectionFilter}
                  onChange={(e) => handleSectionChange(e.target.value)}
                >
                  <option value="">All sections</option>
                  {sectionOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <CrIcon name="chev" />
              </div>
            </div>
          </div>
        </div>

        <div className="w">
          {loading ? (
            <div>
              <div className="cd-gh">
                <h2>Loading directory</h2>
                <span>…</span>
                <i />
              </div>
              <div className="cd-gr">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="cd-c cd-skel" aria-hidden="true">
                    <div className="cd-skel-av" />
                    <div className="cd-bd">
                      <div className="cd-skel-line" style={{ width: "62%" }} />
                      <div className="cd-skel-tags">
                        <div className="cd-skel-pill" style={{ width: "48px" }} />
                        <div className="cd-skel-pill" style={{ width: "68px" }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : error && crs.length === 0 ? (
            <div className="cd-em">
              <b>Could not load CR directory</b>
              <span>{error}</span>
              <div>
                <button type="button" onClick={() => setRetryTick((t) => t + 1)}>
                  Try again
                </button>
              </div>
            </div>
          ) : groupedBatches.length === 0 ? (
            <div className="cd-em">
              <b>No CRs found</b>
              Try a different name, batch or section.
            </div>
          ) : (
            groupedBatches.map((group) => {
              const limit = shownByBatch[group.batchKey] ?? PAGE_SIZE;
              const visibleMembers = group.members.slice(0, limit);
              const remaining = group.members.length - visibleMembers.length;

              return (
                <div key={group.batchKey}>
                  <div className="cd-gh" id={`b-${group.batchKey}`}>
                    <h2>{group.title}</h2>
                    <span>
                      {group.members.length} CR{group.members.length === 1 ? "" : "s"}
                    </span>
                    <i />
                  </div>
                  <div className="cd-gr">
                    {visibleMembers.map((cr) => {
                      const batchSectionTag =
                        cr.batch && cr.section
                          ? `${cr.batch}-${cr.section}`
                          : cr.batch || cr.section || "CR";
                      return (
                        <button
                          key={cr.id}
                          type="button"
                          className="cd-c"
                          style={{ "--dc": getDeptColor(cr.department) } as React.CSSProperties}
                          onClick={() => setSelectedCr(cr)}
                        >
                          <CrAvatar name={cr.name} photo={cr.photo} dept={cr.department} />
                          <div className="cd-bd">
                            <b>
                              <span>{cr.name}</span>
                              {cr.verified && <CrIcon name="vf1" />}
                            </b>
                            <div className="cd-tg">
                              <span className="d">{cr.department}</span>
                              <span>{batchSectionTag}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {remaining > 0 && (
                    <div className="cd-mr">
                      <button
                        type="button"
                        onClick={() =>
                          setShownByBatch((prev) => ({
                            ...prev,
                            [group.batchKey]: limit + PAGE_SIZE,
                          }))
                        }
                      >
                        Show {remaining} more
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="w">
          <div className="cd-cta">
            <div>
              <h2>Are you a CR?</h2>
              <p>
                Get verified to post class updates, exams and announcements for your section.
              </p>
            </div>
            <Link href="/crs">
              Get CR access <CrIcon name="arr" />
            </Link>
          </div>
        </div>

        <div
          className={`msc${selectedCr ? " on" : ""}`}
          onClick={() => setSelectedCr(null)}
          aria-hidden={!selectedCr}
        />

        <div
          className={`mo${selectedCr ? " on" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cd-modal-name"
          aria-hidden={!selectedCr}
        >
          <button
            className="x"
            type="button"
            aria-label="Close"
            onClick={() => setSelectedCr(null)}
          >
            <CrIcon name="x1" />
          </button>

          {selectedCr && (
            <div
              className="md"
              style={{ "--dc": getDeptColor(selectedCr.department) } as React.CSSProperties}
            >
              <CrAvatar
                key={selectedCr.id}
                name={selectedCr.name}
                photo={selectedCr.photo}
                dept={selectedCr.department}
              />
              <h2 id="cd-modal-name">{selectedCr.name}</h2>
              <span className="bg">
                <CrIcon name="cap" />
                {modalRoleBadge}
              </span>

              {(selectedCr.phone || selectedCr.email) && (
                <div className="ab">
                  {selectedCr.phone && (
                    <a className="p" href={`tel:${cleanPhone(selectedCr.phone)}`}>
                      <CrIcon name="ph1" />
                      Call CR
                    </a>
                  )}
                  {selectedCr.email && (
                    <a
                      className={selectedCr.phone ? undefined : "p"}
                      href={`mailto:${selectedCr.email}`}
                    >
                      <CrIcon name="ml1" />
                      Email CR
                    </a>
                  )}
                </div>
              )}

              <div className="tg2">
                {selectedCr.studentId && (
                  <button
                    className={`tl${selectedCr.phone ? "" : " full"}`}
                    type="button"
                    onClick={() => copyText(selectedCr.studentId, "Student ID")}
                  >
                    <span className="ic">
                      <CrIcon name="id1" />
                    </span>
                    <div>
                      <b>{selectedCr.studentId}</b>
                      <small>Student ID</small>
                    </div>
                  </button>
                )}

                {selectedCr.phone && (
                  <button
                    className={`tl${selectedCr.studentId ? "" : " full"}`}
                    type="button"
                    onClick={() => copyText(selectedCr.phone, "Phone")}
                  >
                    <span className="ic">
                      <CrIcon name="ph1" />
                    </span>
                    <div>
                      <b>{selectedCr.phone}</b>
                      <small>Phone</small>
                    </div>
                  </button>
                )}

                {selectedCr.email && (
                  <div className="full">
                    <button
                      className="tl"
                      type="button"
                      onClick={() => copyText(selectedCr.email, "Email")}
                    >
                      <span className="ic">
                        <CrIcon name="ml1" />
                      </span>
                      <div>
                        <b>{selectedCr.email}</b>
                        <small>Email</small>
                      </div>
                    </button>
                  </div>
                )}

                {(effectiveWhatsapp || effectiveTelegram) && (
                  <div className="tg2-pair">
                    {effectiveWhatsapp && (
                      <a
                        className="tl"
                        href={buildWhatsAppHref(effectiveWhatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="ic">
                          <CrIcon name="wa1" />
                        </span>
                        <div>
                          <b>{effectiveWhatsapp}</b>
                          <small>WhatsApp</small>
                        </div>
                      </a>
                    )}

                    {effectiveTelegram && (
                      <a
                        className="tl"
                        href={buildTelegramHref(effectiveTelegram)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="ic">
                          <CrIcon name="tg1" />
                        </span>
                        <div>
                          <b>{formatTelegramDisplay(effectiveTelegram)}</b>
                          <small>Telegram</small>
                        </div>
                      </a>
                    )}
                  </div>
                )}

                {selectedCr.facebookId && (
                  <div className="full">
                    <a
                      className="tl"
                      href={buildFacebookHref(selectedCr.facebookId)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="ic">
                        <CrIcon name="fb1" />
                      </span>
                      <div>
                        <b>View Facebook profile</b>
                        <small>Social media</small>
                      </div>
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={`cd-ts${toastMsg ? " on" : ""}`} role="status" aria-live="polite">
          {toastMsg ?? ""}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
