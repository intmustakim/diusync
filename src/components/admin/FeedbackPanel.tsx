"use client";

import { useState, useMemo, useEffect } from "react";
import {
  MessageSquareHeart,
  Star,
  CheckCircle2,
  XCircle,
  Clock,
  Pin,
  Trash2,
  Search,
  Filter,
  MessageCircle,
  Send,
  Eye,
  Sparkles,
  ShieldCheck,
  User,
  GraduationCap,
  Building,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Settings,
  Phone,
  Mail,
  Bug,
  RotateCcw,
  Save,
  HelpCircle,
  Loader2,
  ChevronDown,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useFeedbacks, useSiteConfig, dbWrite } from "@/lib/db";
import { DEFAULT_FEEDBACK_CONFIG } from "@/lib/defaults";
import type {
  FeedbackItem,
  FeedbackStatus,
  FeedbackCategory,
  FeedbackConfig,
} from "@/lib/types";
import "./admin-dashboard.css";

const CATEGORY_LABELS: Record<FeedbackCategory, { label: string; color: string }> = {
  feature: { label: "Feature Request", color: "bg-blue-500/15 text-blue-500 border-blue-500/30" },
  bug: { label: "Bug Report", color: "bg-rose-500/15 text-rose-500 border-rose-500/30" },
  appreciation: { label: "Appreciation", color: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" },
  suggestion: { label: "Suggestion", color: "bg-amber-500/15 text-amber-500 border-amber-500/30" },
  uiux: { label: "UI / UX Design", color: "bg-purple-500/15 text-purple-500 border-purple-500/30" },
  other: { label: "General", color: "bg-[var(--sub)] text-[var(--fg)] border-[var(--bd)]" },
};

function SettingField({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[var(--fg)]">
        {label}
      </label>
      {description && (
        <p className="text-[11px] text-[var(--mut)] leading-relaxed">{description}</p>
      )}
      {children}
    </div>
  );
}

export function FeedbackPanel({ userEmail }: { userEmail?: string }) {
  const { feedbacks, loading } = useFeedbacks(false);
  const { config } = useSiteConfig();

  // Main Tab Navigation: Reviews vs Page & Contact Settings
  const [activeMainTab, setActiveMainTab] = useState<"reviews" | "settings">("reviews");

  // Reviews Filter & Search states
  const [tabFilter, setTabFilter] = useState<"all" | FeedbackStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Review Action states
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [replyingItem, setReplyingItem] = useState<FeedbackItem | null>(null);
  const [replyText, setReplyText] = useState("");

  // Settings Draft State
  const [settingsDraft, setSettingsDraft] = useState<FeedbackConfig>(DEFAULT_FEEDBACK_CONFIG);
  const [dirtySettings, setDirtySettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    if (!dirtySettings && config?.feedback) {
      setSettingsDraft({
        ...DEFAULT_FEEDBACK_CONFIG,
        ...config.feedback,
      });
    }
  }, [config?.feedback, dirtySettings]);

  const handleSettingChange = (key: keyof FeedbackConfig, value: string | boolean) => {
    setDirtySettings(true);
    setSettingsDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      await dbWrite.setSiteSection("feedback", settingsDraft);
      setDirtySettings(false);
      toast.success("Feedback & Support page settings saved successfully!");
    } catch {
      toast.error("Failed to save feedback page settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetSettings = () => {
    if (confirm("Reset all Feedback page settings to DIU Sync defaults?")) {
      setSettingsDraft(DEFAULT_FEEDBACK_CONFIG);
      setDirtySettings(true);
    }
  };

  // Stats calculation
  const stats = useMemo(() => {
    const total = feedbacks.length;
    const pending = feedbacks.filter((f) => f.status === "pending").length;
    const approved = feedbacks.filter((f) => f.status === "approved").length;
    const rejected = feedbacks.filter((f) => f.status === "rejected").length;
    const totalRating = feedbacks.reduce((acc, f) => acc + (f.rating || 5), 0);
    const avgRating = total > 0 ? (totalRating / total).toFixed(1) : "5.0";
    return { total, pending, approved, rejected, avgRating };
  }, [feedbacks]);

  // Filtered list of feedbacks
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((item) => {
      if (tabFilter !== "all" && item.status !== tabFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name?.toLowerCase().includes(q);
        const matchesTitle = item.title?.toLowerCase().includes(q);
        const matchesMessage = item.message?.toLowerCase().includes(q);
        const matchesDept = item.department?.toLowerCase().includes(q);
        const matchesStudentId = item.studentId?.toLowerCase().includes(q);
        if (!matchesName && !matchesTitle && !matchesMessage && !matchesDept && !matchesStudentId) {
          return false;
        }
      }
      return true;
    });
  }, [feedbacks, tabFilter, categoryFilter, searchQuery]);

  // Review Handlers
  const handleApprove = async (item: FeedbackItem) => {
    setProcessingId(item.id);
    try {
      await dbWrite.updateFeedbackStatus(item.id, "approved", userEmail || "Admin");
      toast.success(`Feedback from ${item.name} is now approved & live!`);
    } catch {
      toast.error("Failed to approve feedback");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (item: FeedbackItem) => {
    setProcessingId(item.id);
    try {
      await dbWrite.updateFeedbackStatus(item.id, "rejected", userEmail || "Admin");
      toast.info(`Feedback from ${item.name} marked as rejected.`);
    } catch {
      toast.error("Failed to reject feedback");
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleFeatured = async (item: FeedbackItem) => {
    setProcessingId(item.id);
    const nextState = !item.isFeatured;
    try {
      await dbWrite.toggleFeedbackFeatured(item.id, nextState);
      toast.success(nextState ? "Pinned to featured reviews!" : "Unpinned from featured reviews.");
    } catch {
      toast.error("Failed to update featured status");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setProcessingId(id);
    try {
      await dbWrite.deleteFeedback(id);
      setConfirmDeleteId(null);
      toast.success("Feedback deleted successfully");
    } catch {
      toast.error("Failed to delete feedback");
    } finally {
      setProcessingId(null);
    }
  };

  const handleSendReply = async () => {
    if (!replyingItem) return;
    try {
      await dbWrite.updateFeedbackReply(replyingItem.id, replyText.trim(), userEmail || "Admin");
      toast.success("Official reply published!");
      setReplyingItem(null);
      setReplyText("");
    } catch {
      toast.error("Failed to submit reply");
    }
  };

  return (
    <div className="diu-admin-wrap diu-feedback-wrap">
      {/* 1:1 Lead Section */}
      <div className="diu-fac-lead">
        <h1>Feedback &amp; Reviews</h1>
        <p className="diu-lead-sub">
          Review student suggestions, bug submissions, appreciation notes, and manage public /feedback wall visibility.
        </p>
      </div>

      {/* Pill Tabs */}
      <div className="diu-dash-ch mb-5">
        <button
          type="button"
          aria-pressed={activeMainTab === "reviews"}
          className={activeMainTab === "reviews" ? "active" : ""}
          onClick={() => setActiveMainTab("reviews")}
        >
          Reviews ({feedbacks.length})
          {stats.pending > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-black">
              {stats.pending}
            </span>
          )}
        </button>
        <button
          type="button"
          aria-pressed={activeMainTab === "settings"}
          className={activeMainTab === "settings" ? "active" : ""}
          onClick={() => setActiveMainTab("settings")}
        >
          Page &amp; Contact Settings
          {dirtySettings && <span className="ml-1.5 h-2 w-2 rounded-full bg-amber-400 inline-block" />}
        </button>
      </div>

      {/* ===================== TAB 1: REVIEWS MANAGEMENT ===================== */}
      {activeMainTab === "reviews" && (
        <div className="diu-fac-lay">
          {/* Left Sticky Sidebar */}
          <aside className="diu-fac-side">
            {/* Metrics Card */}
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                  <Star className="h-4 w-4 fill-amber-500" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--fg)] tracking-tight">Review Metrics</h3>
                  <p className="text-[11px] text-[var(--mut)]">Community ratings</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Total Submissions</small>
                  <b className="text-lg font-bold text-[var(--fg)] mt-0.5 block">{stats.total}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Pending Review</small>
                  <b className="text-lg font-bold text-amber-500 mt-0.5 block">{stats.pending}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Approved &amp; Live</small>
                  <b className="text-lg font-bold text-emerald-500 mt-0.5 block">{stats.approved}</b>
                </div>
                <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                  <small className="block text-[11px] text-[var(--mut)] font-semibold">Avg Rating</small>
                  <b className="text-lg font-bold text-[var(--fg)] mt-0.5 block flex items-center gap-1">
                    {stats.avgRating} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 inline" />
                  </b>
                </div>
              </div>

              <Link
                href="/feedback"
                target="_blank"
                className="diu-fac-bt w-full text-xs justify-center"
              >
                <span>View Public /feedback Wall</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Category Filter Pills Card */}
            <div className="diu-fac-cd space-y-3">
              <h4 className="text-xs font-bold text-[var(--fg)] uppercase tracking-wider">Categories</h4>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  style={
                    categoryFilter === "all"
                      ? { backgroundColor: "var(--fg)", color: "var(--bg)" }
                      : undefined
                  }
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    categoryFilter === "all"
                      ? "!bg-[var(--fg)] !text-[var(--bg)] shadow-xs"
                      : "text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--sub)]"
                  }`}
                >
                  <span>All Categories</span>
                  <span className="font-mono text-[11px]">{feedbacks.length}</span>
                </button>
                {Object.entries(CATEGORY_LABELS).map(([catKey, catVal]) => {
                  const count = feedbacks.filter((f) => f.category === catKey).length;
                  const isActive = categoryFilter === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setCategoryFilter(catKey)}
                      style={
                        isActive
                          ? { backgroundColor: "var(--fg)", color: "var(--bg)" }
                          : undefined
                      }
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "!bg-[var(--fg)] !text-[var(--bg)] shadow-xs"
                          : "text-[var(--mut)] hover:text-[var(--fg)] hover:bg-[var(--sub)]"
                      }`}
                    >
                      <span>{catVal.label}</span>
                      <span className="font-mono text-[11px] opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Main Column */}
          <section className="diu-fac-mn">
            {/* Search & Status Filter Toolbar */}
            <div className="diu-fac-tb">
              <div className="diu-fac-sf">
                <Search className="diu-fac-si" />
                <input
                  type="text"
                  placeholder="Search name, message, ID, department..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="diu-fac-sc"
                    onClick={() => setSearchQuery("")}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div className="diu-fac-sw">
                <select
                  className="diu-fac-sl"
                  value={tabFilter}
                  onChange={(e) => setTabFilter(e.target.value as any)}
                >
                  <option value="all">All Statuses ({stats.total})</option>
                  <option value="pending">Pending ({stats.pending})</option>
                  <option value="approved">Approved &amp; Live ({stats.approved})</option>
                  <option value="rejected">Rejected ({stats.rejected})</option>
                </select>
                <ChevronDown className="diu-fac-sa" />
              </div>
            </div>

            {/* Action Bar */}
            <div className="my-3.5 px-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--mut)]">
                Showing {filteredFeedbacks.length} feedback item{filteredFeedbacks.length === 1 ? "" : "s"}
              </span>

              {tabFilter === "pending" && stats.pending > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-500 bg-amber-500/15 px-2.5 py-1 rounded-lg">
                    {stats.pending} awaiting moderation
                  </span>
                </div>
              )}
            </div>

            {/* Feedbacks List */}
            {loading ? (
              <div className="diu-fac-cd p-12 text-center text-xs text-[var(--mut)]">
                <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-[var(--fg)]" />
                Loading community feedbacks...
              </div>
            ) : filteredFeedbacks.length === 0 ? (
              <div className="diu-fac-cd p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[var(--sub)] flex items-center justify-center mx-auto text-[var(--mut)]">
                  <MessageSquareHeart className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-[var(--fg)]">No feedback found</h3>
                <p className="text-xs text-[var(--mut)] max-w-sm mx-auto">
                  {searchQuery || tabFilter !== "all" || categoryFilter !== "all"
                    ? "Try resetting your search query or category filters."
                    : "When students share their thoughts or report bugs, they will show up here."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredFeedbacks.map((item) => {
                  const catInfo = CATEGORY_LABELS[item.category] || CATEGORY_LABELS.other;
                  const isConfirming = confirmDeleteId === item.id;
                  const isProcessing = processingId === item.id;

                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 space-y-3 transition-colors ${
                        item.status === "rejected" ? "opacity-65" : ""
                      }`}
                    >
                      {/* Top Header: Student Info + Rating & Status */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full shrink-0 bg-amber-500/15 text-amber-500 font-bold text-xs flex items-center justify-center">
                            {item.name ? item.name.slice(0, 2).toUpperCase() : "ST"}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <b className="text-sm font-bold text-[var(--fg)] tracking-tight">
                                {item.name || "Anonymous Student"}
                              </b>
                              {item.studentId && (
                                <span className="text-[11px] font-mono text-[var(--mut)]">
                                  ({item.studentId})
                                </span>
                              )}
                              {item.department && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--sub)] border border-[var(--bd)] text-[var(--fg)]">
                                  {item.department}
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase ${catInfo.color}`}
                              >
                                {catInfo.label}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  s <= (item.rating || 5)
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-[var(--mut)]/30"
                                }`}
                              />
                            ))}
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              item.status === "approved"
                                ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                                : item.status === "pending"
                                ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                                : "bg-rose-500/15 text-rose-500 border border-rose-500/30"
                            }`}
                          >
                            {item.status === "approved"
                              ? "Live on Wall"
                              : item.status === "pending"
                              ? "Pending"
                              : "Rejected"}
                          </span>
                        </div>
                      </div>

                      {/* Feedback Body */}
                      <div className="space-y-1.5">
                        {item.title && (
                          <h4 className="text-xs font-bold text-[var(--fg)]">{item.title}</h4>
                        )}
                        <p className="text-[13px] text-[var(--mut)] leading-relaxed whitespace-pre-wrap break-words">
                          {item.message}
                        </p>

                        {item.adminReply && (
                          <div className="mt-2 p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)] text-xs">
                            <span className="font-bold text-[var(--fg)] block mb-0.5">
                              Admin Reply ({item.adminRepliedBy || "Staff"}):
                            </span>
                            <span className="text-[var(--mut)]">{item.adminReply}</span>
                          </div>
                        )}
                      </div>

                      {/* Footer: Timestamp & Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[var(--bd)]">
                        <small className="text-[11px] text-[var(--mut)] font-sans">
                          {new Date(item.createdAt).toLocaleString()}
                        </small>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => void handleApprove(item)}
                              disabled={isProcessing}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors cursor-pointer disabled:opacity-50"
                              title="Approve & Publish to Wall"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                          )}

                          {item.status !== "rejected" && (
                            <button
                              type="button"
                              onClick={() => void handleReject(item)}
                              disabled={isProcessing}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-50"
                              title="Reject review"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleToggleFeatured(item)}
                            disabled={isProcessing}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                              item.isFeatured
                                ? "border-amber-500/40 bg-amber-500/15 text-amber-500"
                                : "border-[var(--bd)] bg-[var(--sub)] text-[var(--fg)] hover:border-[var(--mut)]"
                            }`}
                            title={item.isFeatured ? "Unpin from featured" : "Pin to featured"}
                          >
                            <Pin className={`h-3.5 w-3.5 ${item.isFeatured ? "fill-current" : ""}`} />
                            <span>{item.isFeatured ? "Pinned" : "Pin"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setReplyingItem(item);
                              setReplyText(item.adminReply || "");
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--bd)] bg-[var(--sub)] text-[var(--fg)] hover:border-[var(--mut)] transition-colors cursor-pointer"
                            title="Write official reply"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{item.adminReply ? "Edit Reply" : "Reply"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirming) {
                                void handleDelete(item.id, item.name || "Student");
                              } else {
                                setConfirmDeleteId(item.id);
                                setTimeout(
                                  () => setConfirmDeleteId((prev) => (prev === item.id ? null : prev)),
                                  3000
                                );
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              isConfirming
                                ? "border-rose-500 bg-rose-500 text-white"
                                : "border-[var(--bd)] bg-[var(--sub)] text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/10"
                            }`}
                            title={isConfirming ? "Confirm permanent delete" : "Delete feedback"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{isConfirming ? "Confirm?" : "Delete"}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================== TAB 2: SETTINGS MANAGEMENT ===================== */}
      {activeMainTab === "settings" && (
        <div className="space-y-6">
          {/* Top Save Toolbar */}
          <div className="diu-fac-cd flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--fg)]">Public Support &amp; Feedback Page Configuration</h3>
              <p className="text-xs text-[var(--mut)]">Control hero copy, contact desk channels, and submission texts.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetSettings}
                className="diu-fac-bt text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings || !dirtySettings}
                style={{ backgroundColor: "var(--fg)", color: "var(--bg)" }}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-bold !bg-[var(--fg)] !text-[var(--bg)] hover:opacity-90 disabled:opacity-45 transition cursor-pointer"
              >
                {savingSettings ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Direct Maintainer Desk */}
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[var(--bd)]">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[var(--fg)] text-sm">Direct Support Desk Channels</h4>
                  <p className="text-[11px] text-[var(--mut)]">Direct student contact avenues.</p>
                </div>
              </div>

              <div className="space-y-3">
                <SettingField label="WhatsApp Number / Username / Link">
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber || ""}
                    onChange={(e) => handleSettingChange("whatsappNumber", e.target.value)}
                    placeholder="+880 1XXXXXXXXX, username, or wa.me/..."
                    className="diu-fac-in w-full"
                  />
                </SettingField>

                <SettingField label="Support Email Address">
                  <input
                    type="email"
                    value={settingsDraft.supportEmail || ""}
                    onChange={(e) => handleSettingChange("supportEmail", e.target.value)}
                    placeholder="support@diusync.com"
                    className="diu-fac-in w-full"
                  />
                </SettingField>

                <SettingField label="Telegram Channel / Support Link">
                  <input
                    type="url"
                    value={settingsDraft.telegramLink || ""}
                    onChange={(e) => handleSettingChange("telegramLink", e.target.value)}
                    placeholder="https://t.me/..."
                    className="diu-fac-in w-full"
                  />
                </SettingField>

                <SettingField label="Bug Report Portal Link">
                  <input
                    type="text"
                    value={settingsDraft.bugReportLink || ""}
                    onChange={(e) => handleSettingChange("bugReportLink", e.target.value)}
                    placeholder="/bug"
                    className="diu-fac-in w-full"
                  />
                </SettingField>
              </div>
            </div>

            {/* Hero Copy & Headline Banner */}
            <div className="diu-fac-cd space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[var(--bd)]">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-[var(--fg)] text-sm">Hero Copy &amp; Feedback Banner</h4>
                  <p className="text-[11px] text-[var(--mut)]">Prominent headlines shown to students.</p>
                </div>
              </div>

              <div className="space-y-3">
                <SettingField label="Page Main Title">
                  <input
                    type="text"
                    value={settingsDraft.pageTitle || ""}
                    onChange={(e) => handleSettingChange("pageTitle", e.target.value)}
                    placeholder="Support & Community Feedback"
                    className="diu-fac-in w-full font-bold"
                  />
                </SettingField>

                <SettingField label="Hero Badge Label">
                  <input
                    type="text"
                    value={settingsDraft.heroBadge || ""}
                    onChange={(e) => handleSettingChange("heroBadge", e.target.value)}
                    placeholder="Community Voice & Support Desk"
                    className="diu-fac-in w-full"
                  />
                </SettingField>

                <SettingField label="Banner Main Heading">
                  <input
                    type="text"
                    value={settingsDraft.bannerHeading || ""}
                    onChange={(e) => handleSettingChange("bannerHeading", e.target.value)}
                    placeholder="Have a thought or suggestion for DIU Sync?"
                    className="diu-fac-in w-full font-bold"
                  />
                </SettingField>

                <SettingField label="Banner Button Label">
                  <input
                    type="text"
                    value={settingsDraft.bannerButtonText || ""}
                    onChange={(e) => handleSettingChange("bannerButtonText", e.target.value)}
                    placeholder="Leave Your Feedback"
                    className="diu-fac-in w-full"
                  />
                </SettingField>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal */}
      {replyingItem && (
        <div
          className="diu-modal-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReplyingItem(null);
          }}
        >
          <div
            className="diu-modal-box max-w-md animate-in fade-in zoom-in-95 duration-150"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="diu-modal-header">
              <div>
                <h3 className="text-base font-bold text-[var(--fg)]">
                  Reply to {replyingItem.name || "Student"}
                </h3>
                <p className="text-xs text-[var(--mut)]">
                  Your reply will be displayed publicly below their review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyingItem(null)}
                className="w-8 h-8 rounded-full border border-[var(--bd)] flex items-center justify-center text-[var(--mut)] hover:text-[var(--fg)] transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="diu-modal-body space-y-3">
              <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)] text-xs text-[var(--mut)]">
                &ldquo;{replyingItem.message}&rdquo;
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--fg)]">Official Response *</label>
                <textarea
                  required
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--bd)] bg-[var(--sub)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--fg)] leading-relaxed"
                  placeholder="Thank you for your valuable feedback! We have scheduled this for our next update..."
                />
              </div>
            </div>

            <div className="diu-modal-footer">
              <button
                type="button"
                onClick={() => setReplyingItem(null)}
                className="diu-fac-bt"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendReply}
                disabled={!replyText.trim()}
                className="diu-bt p"
              >
                <Send className="h-3.5 w-3.5" />
                Publish Reply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
