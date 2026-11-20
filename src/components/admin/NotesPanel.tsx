"use client";

import { useState, useEffect, useMemo } from "react";
import {
  FileText,
  Lock,
  Unlock,
  Download,
  Eye,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  KeyRound,
  RefreshCw,
  FolderOpen,
  X,
  Layers,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { SafeHandNote } from "@/lib/notes";
import { auth } from "@/lib/firebase";
import "./admin-dashboard.css";

export function NotesPanel() {
  const [notes, setNotes] = useState<SafeHandNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [refreshing, setRefreshing] = useState(false);

  // Password Modal State
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<SafeHandNote | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [submittingPassword, setSubmittingPassword] = useState(false);

  // Delete Confirm Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingNote, setDeletingNote] = useState<SafeHandNote | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchNotes = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/notes");
      const data = await res.json();
      if (data.success && Array.isArray(data.notes)) {
        setNotes(data.notes);
      } else {
        toast.error("Failed to load hand notes");
      }
    } catch {
      toast.error("Network error while loading notes");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const getAdminToken = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("You must be logged in as an admin");
    return await user.getIdToken();
  };

  // Toggle allow download
  const handleToggleDownload = async (note: SafeHandNote) => {
    try {
      const token = await getAdminToken();
      const updatedValue = !note.allowDownload;

      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ allowDownload: updatedValue }),
      });

      const data = await res.json();
      if (data.success) {
        setNotes((prev) =>
          prev.map((n) => (n.id === note.id ? { ...n, allowDownload: updatedValue } : n))
        );
        toast.success(
          updatedValue
            ? `Download enabled for "${note.title}"`
            : `Download restricted (View Only) for "${note.title}"`
        );
      } else {
        toast.error(data.error || "Failed to update download setting");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update note");
    }
  };

  // Set or remove password
  const handleSavePassword = async () => {
    if (!activeNote) return;
    try {
      setSubmittingPassword(true);
      const token = await getAdminToken();

      const shouldProtect = Boolean(newPassword.trim());
      const res = await fetch(`/api/notes/${activeNote.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isPasswordProtected: shouldProtect,
          password: shouldProtect ? newPassword.trim() : null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === activeNote.id
              ? {
                  ...n,
                  isPasswordProtected: shouldProtect,
                  hasPassword: shouldProtect,
                }
              : n
          )
        );
        toast.success(
          shouldProtect
            ? `Password lock activated for "${activeNote.title}"`
            : `Password lock removed for "${activeNote.title}"`
        );
        setPasswordModalOpen(false);
        setActiveNote(null);
        setNewPassword("");
      } else {
        toast.error(data.error || "Failed to update password");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to set password");
    } finally {
      setSubmittingPassword(false);
    }
  };

  // Delete note from Drive and Firebase
  const handleDeleteNote = async () => {
    if (!deletingNote) return;
    try {
      setIsDeleting(true);
      const token = await getAdminToken();

      const res = await fetch(`/api/notes/${deletingNote.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (data.success) {
        setNotes((prev) => prev.filter((n) => n.id !== deletingNote.id));
        toast.success(`"${deletingNote.title}" deleted from Drive & Database`);
        setDeleteModalOpen(false);
        setDeletingNote(null);
      } else {
        toast.error(data.error || "Failed to delete note");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete note");
    } finally {
      setIsDeleting(false);
    }
  };

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchesDept = deptFilter === "ALL" || n.department === deptFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.courseCode.toLowerCase().includes(q) ||
        (n.courseTitle && n.courseTitle.toLowerCase().includes(q)) ||
        n.uploaderName.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [notes, deptFilter, search]);

  const uniqueDepts = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => {
      if (n.department) set.add(n.department);
    });
    return ["ALL", ...Array.from(set).sort()];
  }, [notes]);

  const totalDownloads = useMemo(() => {
    return notes.reduce((acc, curr) => acc + (curr.downloads || 0), 0);
  }, [notes]);

  const totalViews = useMemo(() => {
    return notes.reduce((acc, curr) => acc + (curr.views || 0), 0);
  }, [notes]);

  const totalProtected = useMemo(() => {
    return notes.filter((n) => n.hasPassword).length;
  }, [notes]);

  return (
    <div className="diu-admin-wrap diu-notes-wrap">
      {/* Lead Section */}
      <div className="diu-rtn-lead">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="diu-lead-title font-sans">Hand Notes & Files</h1>
            <p className="diu-lead-sub">
              Manage student-contributed lecture notes and study resources. Enforce password protection, toggle download access, or prune obsolete documents.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchNotes}
            disabled={refreshing}
            className="diu-bt"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Stat Grid */}
      <div className="diu-rtn-stat-grid">
        <div className="diu-rtn-stat-card">
          <small>Total Hand Notes</small>
          <b>{notes.length}</b>
          <span>Uploaded documents</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Protected Files</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl">{totalProtected}</b>
            {totalProtected > 0 && (
              <span className="diu-doc-pl wn" style={{ height: "24px", fontSize: "11px" }}>
                <Lock className="h-3 w-3" /> Locked
              </span>
            )}
          </div>
          <span>PIN required to view</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Cumulative Downloads</small>
          <b>{totalDownloads.toLocaleString()}</b>
          <span>Total offline saves</span>
        </div>

        <div className="diu-rtn-stat-card">
          <small>Total Views</small>
          <div className="flex items-center gap-2 mt-1">
            <b className="text-xl text-blue-500">{totalViews.toLocaleString()}</b>
            <span className="diu-doc-pl ok" style={{ height: "24px", fontSize: "11px" }}>
              <Eye className="h-3 w-3" /> Live
            </span>
          </div>
          <span>Community engagements</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="diu-card p-5 mt-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--mut)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, course code (e.g. SWE111), subject or contributor..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--bd)] bg-[var(--sub)] text-sm text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--mut)] font-semibold">
              {filteredNotes.length} matching {filteredNotes.length === 1 ? "note" : "notes"}
            </span>
          </div>
        </div>

        {/* Department Filter Chips */}
        {uniqueDepts.length > 1 && (
          <div className="diu-rtn-dept-bar" style={{ marginTop: 0 }}>
            {uniqueDepts.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`diu-rtn-dept-chip ${deptFilter === dept ? "active" : ""}`}
              >
                {dept}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notes List */}
      <div className="mt-6">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--mut)]">
            Loading hand notes...
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="diu-card diu-doc-em p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--sub)] text-[var(--mut)]">
              <FolderOpen className="h-7 w-7" />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-[var(--fg)]">No hand notes found</h3>
              <p className="mt-1 text-xs text-[var(--mut)]">
                {search ? "No notes matched your search query." : "No hand notes have been uploaded to this category yet."}
              </p>
            </div>
          </div>
        ) : (
          <div className="diu-ver-list">
            {filteredNotes.map((note) => (
              <div key={note.id} className="diu-ver-item">
                <div className="diu-ver-top">
                  <div className="min-w-0">
                    <div className="diu-ver-title">
                      <span className="diu-rtn-dept-chip active" style={{ height: "24px", fontSize: "11px", padding: "0 8px" }}>
                        {note.department}
                      </span>
                      <span className="text-[var(--fg)]">{note.title}</span>
                      {note.hasPassword && (
                        <span className="diu-doc-pl wn" style={{ height: "24px", fontSize: "11px" }}>
                          <Lock className="h-3 w-3" /> Password Protected
                        </span>
                      )}
                    </div>

                    <div className="diu-ver-meta">
                      Course: <strong className="text-[var(--fg)]">{note.courseCode}</strong>
                      {note.courseTitle ? ` · ${note.courseTitle}` : ""}
                      {note.uploaderName ? ` · Shared by ${note.uploaderName}` : ""}
                    </div>

                    <div className="diu-ver-tags">
                      <span className="diu-rtn-tag">
                        <Download className="h-3.5 w-3.5" />
                        {note.downloads || 0} downloads
                      </span>
                      <span className="diu-rtn-tag">
                        <Eye className="h-3.5 w-3.5" />
                        {note.views || 0} views
                      </span>
                      <span className={`diu-doc-pl ${note.allowDownload ? "ok" : "wn"}`}>
                        {note.allowDownload ? "Download Permitted" : "View Only (No Download)"}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="diu-ver-actions">
                    <a
                      href={`/notes/${note.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="diu-bt sm"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> View
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleToggleDownload(note)}
                      className="diu-bt sm"
                      title={note.allowDownload ? "Restrict to view-only" : "Allow file downloads"}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {note.allowDownload ? "Disallow Download" : "Allow Download"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveNote(note);
                        setNewPassword("");
                        setPasswordModalOpen(true);
                      }}
                      className="diu-bt sm"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      {note.hasPassword ? "Change Password" : "Set Password"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeletingNote(note);
                        setDeleteModalOpen(true);
                      }}
                      className="diu-bt cf sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Password Modal */}
      {passwordModalOpen && activeNote && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasswordModalOpen(false);
          }}
        >
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-amber-500" />
                <h3 className="text-base font-bold text-[var(--fg)]">
                  {activeNote.hasPassword ? "Manage Password Lock" : "Set Password Lock"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-4">
              <p className="text-xs text-[var(--mut)]">
                Note: <strong>{activeNote.title}</strong>
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">
                  Access Password
                </label>
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave empty to REMOVE password protection..."
                  className="w-full h-11 rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 text-sm text-[var(--fg)] font-mono outline-none focus:border-[var(--fg)]"
                />
              </div>

              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--mut)] leading-relaxed">
                If you leave this field blank and press save, the password requirement will be disabled and the document will become publicly readable.
              </div>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="diu-bt sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingPassword}
                onClick={handleSavePassword}
                className="diu-bt p sm"
              >
                {submittingPassword ? "Saving..." : "Save Password"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && deletingNote && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteModalOpen(false);
          }}
        >
          <div className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150">
            <div className="diu-modal-header">
              <div className="flex items-center gap-2">
                <Trash2 className="h-5 w-5 text-red-500" />
                <h3 className="text-base font-bold text-[var(--fg)]">Permanently Delete Note?</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="diu-bt sm"
                style={{ width: "32px", height: "32px", padding: 0 }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-3">
              <p className="text-sm text-[var(--fg)]">
                Are you sure you want to delete <strong>{deletingNote.title}</strong>?
              </p>
              <p className="text-xs text-[var(--mut)] leading-relaxed">
                This will delete the file permanently from Google Drive and remove its record from the Firebase Database. This operation cannot be undone.
              </p>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="diu-bt sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteNote}
                className="diu-bt cf sm"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete File"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
