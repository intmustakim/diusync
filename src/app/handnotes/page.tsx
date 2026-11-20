"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Sparkles,
  Search,
  UploadCloud,
  Share2,
  Check,
  RotateCw,
  ChevronDown,
  Eye,
  Lock,
  Download,
  ShieldAlert,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { SafeHandNote } from "@/lib/notes";
import { UploadNoteModal } from "@/components/notes/UploadNoteModal";
import { SiteFooter } from "@/components/SiteFooter";
import "./handnotes.css";

const DEPT_COLORS: Record<string, string> = {
  SWE: "#2563eb",
  CSE: "#7c3aed",
  EEE: "#d97706",
  CIS: "#0d9488",
  Pharmacy: "#db2777",
  BBA: "#16a34a",
  English: "#ea580c",
  Civil: "#475569",
  Textile: "#4f46e5",
  Architecture: "#0891b2",
};

const KIND_COLORS: Record<string, string> = {
  pdf: "#e5484d",
  PDF: "#e5484d",
  docx: "#3b82f6",
  DOCX: "#3b82f6",
  doc: "#3b82f6",
  DOC: "#3b82f6",
  ppt: "#f08a24",
  PPT: "#f08a24",
  pptx: "#f08a24",
  PPTX: "#f08a24",
  img: "#10b981",
  IMG: "#10b981",
};

const BASE_DEPTS = [
  "SWE",
  "CSE",
  "EEE",
  "CIS",
  "Pharmacy",
  "BBA",
  "English",
  "Civil",
  "Textile",
];

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
}

export default function HandNotesPage() {
  const [notes, setNotes] = useState<SafeHandNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"new" | "views" | "az">("new");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const prewarmedSet = useRef<Set<string>>(new Set());

  const handlePrewarm = (id: string) => {
    if (!id || prewarmedSet.current.has(id)) return;
    prewarmedSet.current.add(id);
    fetch(`/api/notes/stream/${id}?prewarm=1`).catch(() => {});
  };

  // Fetch Notes
  const fetchNotes = async (isManual = false) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      setFetchError(null);
      if (isManual) setRefreshing(true);
      const res = await fetch("/api/notes", {
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !Array.isArray(data?.notes)) {
        throw new Error(data?.error || `Failed to load hand notes (${res.status})`);
      }
      setNotes(data.notes);
      try {
        localStorage.setItem("diusync_handnotes_v1", JSON.stringify(data.notes));
      } catch {}
    } catch (err: any) {
      const msg =
        err?.name === "AbortError"
          ? "Loading hand notes timed out. Please check your connection and try again."
          : err?.message || "Failed to load hand notes";
      setFetchError(msg);
      toast.error(msg);
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem("diusync_handnotes_v1");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setNotes(parsed);
          setLoading(false);
        }
      }
    } catch {}
    fetchNotes();
  }, []);

  // Keyboard shortcut '/' to search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (document.activeElement as HTMLElement)?.tagName
        )
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Department counts
  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of notes) {
      if (n.department) {
        counts[n.department] = (counts[n.department] || 0) + 1;
      }
    }
    return counts;
  }, [notes]);

  // Dynamic departments list
  const availableDepts = useMemo(() => {
    const extra = Object.keys(deptCounts).filter(
      (d) => !BASE_DEPTS.includes(d)
    );
    return [...BASE_DEPTS, ...extra];
  }, [deptCounts]);

  // Overall Stats
  const stats = useMemo(() => {
    const totalNotes = notes.length;
    const totalDepts = Object.keys(deptCounts).length;
    const totalViews = notes.reduce((sum, n) => sum + (n.views || 0), 0);
    return { totalNotes, totalDepts, totalViews };
  }, [notes, deptCounts]);

  // Filtered and Sorted notes
  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = notes.filter((n) => {
      const matchDept =
        selectedDept === "ALL" ||
        n.department?.toLowerCase() === selectedDept.toLowerCase();
      if (!matchDept) return false;

      if (!q) return true;
      const combined = [
        n.title,
        n.courseCode,
        n.courseTitle,
        n.topic,
        n.uploaderName,
        n.department,
        n.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return combined.includes(q);
    });

    list.sort((a, b) => {
      if (sortOrder === "views") {
        return (b.views || 0) - (a.views || 0);
      }
      if (sortOrder === "az") {
        return (a.title || "").localeCompare(b.title || "");
      }
      // default: newest
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    return list;
  }, [notes, search, selectedDept, sortOrder]);

  // Copy share link
  const handleShare = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/handnotes/note/${id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement("input");
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopiedId(id);
      setToastMessage("Link copied to clipboard");
      setTimeout(() => setCopiedId(null), 2000);
      setTimeout(() => setToastMessage(null), 2500);
    } catch {
      setToastMessage("Could not copy the link");
      setTimeout(() => setToastMessage(null), 2500);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedDept("ALL");
  };

  return (
    <div className="w-full flex-1">
      <main className="nt-w" id="top">
        {/* Hero Section */}
        <div className="nt-h">
          <span className="nt-pill">
            <Sparkles className="w-4 h-4 text-primary" />
            Google Drive cloud storage
          </span>

          <h1>
            Hand <mark>notes</mark> from
            <br />
            DIU students
          </h1>

          <p>
            Lecture notes, hand-written sheets, lab solutions and study
            material. Shared by students, hosted on Google Drive.
          </p>

          {/* Stats Counters */}
          <div className="nt-st" id="nx-st">
            <div>
              <b>{loading || (fetchError && notes.length === 0) ? "—" : stats.totalNotes}</b>
              <span>Notes</span>
            </div>
            <div>
              <b>{loading || (fetchError && notes.length === 0) ? "—" : stats.totalDepts}</b>
              <span>Departments</span>
            </div>
            <div>
              <b>{loading || (fetchError && notes.length === 0) ? "—" : stats.totalViews.toLocaleString()}</b>
              <span>Views</span>
            </div>
          </div>

          {/* Search & Share bar */}
          <div className="nt-bar">
            <label className="nt-s">
              <Search className="w-5 h-5 text-muted-foreground shrink-0" />
              <input
                ref={searchInputRef}
                id="nx-q"
                type="search"
                placeholder="Search course code, topic, title or author"
                aria-label="Search notes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <kbd>/</kbd>
            </label>

            <button
              type="button"
              className="nt-btn-share"
              id="nx-share"
              onClick={() => setIsUploadOpen(true)}
            >
              <UploadCloud className="w-5 h-5" />
              Share notes
            </button>
          </div>

          {/* Department Chips */}
          <div
            className="nt-ch"
            id="nx-ch"
            role="group"
            aria-label="Filter by department"
          >
            <button
              type="button"
              data-d=""
              aria-pressed={selectedDept === "ALL"}
              onClick={() => setSelectedDept("ALL")}
            >
              All
            </button>

            {availableDepts.map((dept) => {
              const color = DEPT_COLORS[dept] || "#64748b";
              const count = deptCounts[dept] || 0;
              const isSelected = selectedDept.toLowerCase() === dept.toLowerCase();
              return (
                <button
                  key={dept}
                  type="button"
                  data-d={dept}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDept(dept)}
                  style={{ "--dc": color } as React.CSSProperties}
                >
                  <span className="dt"></span>
                  {dept}
                  {count > 0 && <em>{count}</em>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toolbar Header */}
        <div className="nt-tb">
          <h2>
            Available hand notes <span id="nx-n">({filteredNotes.length})</span>
          </h2>

          <div className="nt-sel">
            <select
              id="nx-so"
              aria-label="Sort notes"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as "new" | "views" | "az")
              }
            >
              <option value="new">Newest first</option>
              <option value="views">Most viewed</option>
              <option value="az">Title A to Z</option>
            </select>
            <ChevronDown className="w-4 h-4 pointer-events-none" />
          </div>

          <button
            className={`btn-refresh ${refreshing ? "nt-spin" : ""}`}
            id="nx-rf"
            type="button"
            disabled={refreshing}
            onClick={() => fetchNotes(true)}
          >
            <RotateCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Grid Content */}
        <div className="nt-g" id="nx-g" aria-live="polite">
          {loading ? (
            <>
              <div className="nt-sk"></div>
              <div className="nt-sk"></div>
              <div className="nt-sk"></div>
            </>
          ) : fetchError && notes.length === 0 ? (
            <div className="nt-em">
              <b>Unable to load hand notes</b>
              {fetchError}
              <br />
              <button
                className="btn-clear"
                type="button"
                onClick={() => fetchNotes(true)}
              >
                Try again
              </button>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="nt-em">
              <b>No notes found</b>
              Try a different keyword or department.
              <br />
              <button
                className="btn-clear"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const deptColor = DEPT_COLORS[note.department] || "#64748b";
              const rawType = (note.fileType || "pdf").toUpperCase();
              const kindColor = KIND_COLORS[rawType] || KIND_COLORS[note.fileType] || "#e5484d";
              const authorLetter = (note.uploaderName || "D")
                .charAt(0)
                .toUpperCase();

              return (
                <article
                  key={note.id}
                  className="nt-c"
                  id={`note-${note.id}`}
                  style={{ "--dc": deptColor } as React.CSSProperties}
                  onMouseEnter={() => handlePrewarm(note.id)}
                  onTouchStart={() => handlePrewarm(note.id)}
                >
                  {/* Visual Header / Cover */}
                  <div className="nt-th" data-d={note.department}>
                    <span className="nt-d">{note.department}</span>
                    <span className="nt-code">{note.courseCode}</span>

                    {/* Paper Preview Graphic */}
                    <div
                      className="nt-pg"
                      style={{ "--k": kindColor } as React.CSSProperties}
                    >
                      <i style={{ width: "62%" }}></i>
                      <i></i>
                      <i style={{ width: "82%" }}></i>
                      <i style={{ width: "46%" }}></i>
                      <b>{rawType}</b>
                    </div>

                    {/* Status Badge: View only or Downloadable */}
                    {!note.allowDownload ? (
                      <div
                        className="nt-status-btn view-only"
                        title="View only - downloading is disabled"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>View only</span>
                      </div>
                    ) : (
                      <a
                        href={
                          note.hasPassword
                            ? `/handnotes/note/${note.id}`
                            : `/api/notes/stream/${note.id}?download=1`
                        }
                        download={note.hasPassword ? undefined : note.fileName}
                        onClick={(e) => e.stopPropagation()}
                        className="nt-status-btn downloadable"
                        title={
                          note.hasPassword
                            ? "Password required to view/download"
                            : `Download ${note.fileName}`
                        }
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Downloadable</span>
                      </a>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="nt-b">
                    <h3>{note.title}</h3>

                    {/* Meta Row */}
                    <div className="nt-m">
                      <span className="av nt-av">{authorLetter}</span>
                      <b>{note.uploaderName}</b>
                      <span className="nt-dot" aria-hidden="true" />
                      <span className="nt-size">{formatBytes(note.fileSize)}</span>
                      <span className="nt-dot" aria-hidden="true" />
                      <span className="e">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{note.views || 0}</span>
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="nt-a">
                      <button
                        className="btn-sq"
                        type="button"
                        onClick={(e) => handleShare(note.id, e)}
                        aria-label={`Share ${note.title}`}
                        title="Copy share link"
                      >
                        {copiedId === note.id ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>

                      <Link
                        className="btn-rd"
                        href={`/handnotes/note/${note.id}`}
                        onMouseEnter={() => handlePrewarm(note.id)}
                      >
                        Read note
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </main>

      {/* Floating Toast Notification */}
      <div
        className={`nt-toast ${toastMessage ? "on" : ""}`}
        id="nx-ts"
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>

      {/* Footer from Image 1 */}
      <SiteFooter showVisitorStats={true} />

      {/* Upload Note Modal */}
      <UploadNoteModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={(newNote) => {
          setNotes((prev) => [newNote, ...prev]);
          toast.success("Note uploaded successfully!");
        }}
        defaultDept={selectedDept !== "ALL" ? selectedDept : "SWE"}
      />
    </div>
  );
}
