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
import { AdminButton, Card, Panel, Stat } from "./ui";

const CATEGORY_LABELS: Record<FeedbackCategory, { label: string; color: string }> = {
  feature: { label: "Feature Request", color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  bug: { label: "Bug Report", color: "bg-rose-500/10 text-rose-500 border-rose-500/20" },
  appreciation: { label: "Appreciation", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  suggestion: { label: "Suggestion", color: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
  uiux: { label: "UI / UX Design", color: "bg-purple-500/10 text-purple-500 border-purple-500/20" },
  other: { label: "General", color: "bg-slate-500/10 text-slate-500 border-slate-500/20" },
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
      <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>
      {description && (
        <p className="text-[11px] text-muted-foreground/80 leading-relaxed">{description}</p>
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
      // Tab status filter
      if (tabFilter !== "all" && item.status !== tabFilter) {
        return false;
      }
      // Category filter
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      // Search query filter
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
    if (!confirm(`Are you sure you want to permanently delete feedback from "${name}"?`)) {
      return;
    }
    setProcessingId(id);
    try {
      await dbWrite.deleteFeedback(id);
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
    <Panel
      title="Feedback & Support System"
      description="Manage community reviews, student submissions, and configure the public /feedback page links, help desk channels, and texts."
    >
      {/* Top Header Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveMainTab("reviews")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeMainTab === "reviews"
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <MessageSquareHeart className="h-4 w-4" />
            <span>Community Reviews</span>
            {stats.pending > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-black">
                {stats.pending}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveMainTab("settings")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeMainTab === "settings"
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Page &amp; Contact Settings</span>
            {dirtySettings && (
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </button>
        </div>

        <Link
          href="/feedback"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline self-start sm:self-auto"
        >
          <span>View Public /feedback Page</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* ===================== TAB 1: REVIEWS MANAGEMENT ===================== */}
      {activeMainTab === "reviews" && (
        <div className="space-y-6 pt-2">
          {/* Top Statistics Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Total Feedbacks" value={stats.total} />
            <Card className="p-4 bg-amber-500/5 border-amber-500/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Pending Review
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-amber-500">
                {stats.pending}
              </p>
            </Card>
            <Card className="p-4 bg-emerald-500/5 border-emerald-500/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
                Approved &amp; Live
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-500">
                {stats.approved}
              </p>
            </Card>
            <Card className="p-4 bg-primary/5 border-primary/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Avg Star Rating
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-2xl font-bold tracking-tight text-primary">
                  {stats.avgRating}
                </span>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              </div>
            </Card>
          </div>

          {/* Filters Bar */}
          <Card className="space-y-3 p-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Status Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-secondary/60 rounded-xl border border-border/60">
                <button
                  onClick={() => setTabFilter("all")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    tabFilter === "all"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All ({stats.total})
                </button>
                <button
                  onClick={() => setTabFilter("pending")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    tabFilter === "pending"
                      ? "bg-amber-500 text-black shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Clock className="h-3 w-3" />
                  <span>Pending ({stats.pending})</span>
                </button>
                <button
                  onClick={() => setTabFilter("approved")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    tabFilter === "approved"
                      ? "bg-emerald-500 text-white shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Approved ({stats.approved})</span>
                </button>
                <button
                  onClick={() => setTabFilter("rejected")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                    tabFilter === "rejected"
                      ? "bg-card text-rose-500 shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <XCircle className="h-3 w-3" />
                  <span>Rejected ({stats.rejected})</span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search name, text, dept..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-muted-foreground uppercase mr-1">
                Filter:
              </span>
              <button
                onClick={() => setCategoryFilter("all")}
                className={`px-2.5 py-1 text-xs rounded-lg border transition-colors ${
                  categoryFilter === "all"
                    ? "bg-primary text-primary-foreground border-primary font-semibold"
                    : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                All Categories
              </button>
              {Object.entries(CATEGORY_LABELS).map(([catKey, catVal]) => {
                const isSelected = categoryFilter === catKey;
                return (
                  <button
                    key={catKey}
                    onClick={() => setCategoryFilter(catKey)}
                    className={`px-2.5 py-1 text-xs rounded-lg border transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary font-semibold"
                        : "border-border/60 bg-secondary/30 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {catVal.label}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Feedback Items List */}
          {loading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
              Loading feedback submissions...
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <Card className="py-12 text-center space-y-2">
              <MessageSquareHeart className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-bold text-foreground">No feedbacks found</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No items match your active filters. When students submit feedback, it will appear here for review.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredFeedbacks.map((item) => {
                const catInfo = CATEGORY_LABELS[item.category] || CATEGORY_LABELS.other;
                const isPending = item.status === "pending";
                const isApproved = item.status === "approved";
                const isRejected = item.status === "rejected";
                const isProcessing = processingId === item.id;

                return (
                  <Card
                    key={item.id}
                    className={`p-4 sm:p-5 transition-all ${
                      item.isFeatured
                        ? "ring-1 ring-amber-400/50 bg-amber-400/[0.02]"
                        : isPending
                        ? "border-amber-500/30 bg-amber-500/[0.015]"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      {/* Left: Author & Content */}
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Rating Stars */}
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  s <= (item.rating || 5)
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-muted-foreground/20"
                                }`}
                              />
                            ))}
                          </div>

                          {/* Category Badge */}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${catInfo.color}`}
                          >
                            {catInfo.label}
                          </span>

                          {/* Status Badge */}
                          {isPending && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                              PENDING APPROVAL
                            </span>
                          )}
                          {isApproved && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              LIVE ON WALL
                            </span>
                          )}
                          {isRejected && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                              REJECTED
                            </span>
                          )}

                          {item.isFeatured && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-400/15 text-amber-500 border border-amber-400/30 flex items-center gap-1">
                              <Pin className="h-2.5 w-2.5 fill-current" />
                              PINNED
                            </span>
                          )}
                        </div>

                        {/* Title and Message */}
                        <div>
                          <h4 className="font-bold text-foreground text-sm sm:text-base leading-snug">
                            {item.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed whitespace-pre-wrap">
                            {item.message}
                          </p>
                        </div>

                        {/* Author metadata */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-1">
                          <span className="font-semibold text-foreground flex items-center gap-1">
                            <User className="h-3 w-3 text-primary" />
                            {item.name}
                          </span>
                          {item.department && (
                            <span className="flex items-center gap-1">
                              <Building className="h-3 w-3 text-muted-foreground" />
                              <strong className="text-primary">{item.department}</strong>
                            </span>
                          )}
                          {item.role && (
                            <span className="capitalize px-1.5 py-0.2 rounded bg-secondary text-foreground text-[10px] font-medium">
                              {item.role}
                            </span>
                          )}
                          {item.studentId && <span>ID: {item.studentId}</span>}
                          {item.email && <span className="underline">{item.email}</span>}
                          <span>
                            {new Date(item.createdAt).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        {/* Admin reply display if exists */}
                        {item.adminReply && (
                          <div className="mt-3 p-3 rounded-xl bg-primary/[0.06] border border-primary/20 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold text-primary">
                              <span className="flex items-center gap-1">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Official Reply (by {item.adminRepliedBy || "Admin"})
                              </span>
                              {item.adminRepliedAt && (
                                <span className="text-[10px] text-muted-foreground font-normal">
                                  {new Date(item.adminRepliedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-foreground/90 italic">
                              &ldquo;{item.adminReply}&rdquo;
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Right: Action Buttons */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-end gap-1.5 pt-2 sm:pt-0 shrink-0">
                        {isPending && (
                          <>
                            <button
                              disabled={isProcessing}
                              onClick={() => handleApprove(item)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              disabled={isProcessing}
                              onClick={() => handleReject(item)}
                              className="px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 text-xs font-semibold transition-all border border-border/60"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {isApproved && (
                          <button
                            disabled={isProcessing}
                            onClick={() => handleReject(item)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-rose-500 rounded-lg hover:bg-rose-500/10"
                          >
                            Unpublish
                          </button>
                        )}

                        {isRejected && (
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApprove(item)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-emerald-500 hover:bg-emerald-500/10 rounded-lg"
                          >
                            Re-Approve
                          </button>
                        )}

                        {/* Feature / Pin toggle */}
                        <button
                          disabled={isProcessing}
                          onClick={() => handleToggleFeatured(item)}
                          className={`px-2.5 py-1 text-[11px] rounded-lg transition-colors flex items-center gap-1 ${
                            item.isFeatured
                              ? "bg-amber-400/20 text-amber-500 font-bold"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                          }`}
                        >
                          <Pin className={`h-3 w-3 ${item.isFeatured ? "fill-current" : ""}`} />
                          <span>{item.isFeatured ? "Pinned" : "Pin Review"}</span>
                        </button>

                        {/* Reply Button */}
                        <button
                          disabled={isProcessing}
                          onClick={() => {
                            setReplyingItem(item);
                            setReplyText(item.adminReply || "");
                          }}
                          className="px-2.5 py-1 text-[11px] text-primary hover:bg-primary/10 rounded-lg font-semibold flex items-center gap-1"
                        >
                          <MessageCircle className="h-3 w-3" />
                          <span>{item.adminReply ? "Edit Reply" : "Add Reply"}</span>
                        </button>

                        {/* Delete Button */}
                        <button
                          disabled={isProcessing}
                          onClick={() => handleDelete(item.id, item.name)}
                          className="p-1 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                          title="Delete permanently"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: PAGE & CONTACT SETTINGS ===================== */}
      {activeMainTab === "settings" && (
        <div className="space-y-6 pt-2">
          {/* Card 1: Direct Student Help Desk & Contact Channels (The 4 cards) */}
          <Card className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm sm:text-base">
                  Direct Student Help Desk (4 Support Cards)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure the 4 contact channel cards shown directly after the reviews wall.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingField
                label="Help Desk Section Title"
                description="Heading displayed above the 4 contact channel cards."
              >
                <input
                  type="text"
                  value={settingsDraft.helpDeskTitle || ""}
                  onChange={(e) => handleSettingChange("helpDeskTitle", e.target.value)}
                  placeholder="Direct Student Help Desk"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
                />
              </SettingField>

              <SettingField
                label="Help Desk Section Subtitle"
                description="Subtitle displayed below the section heading."
              >
                <input
                  type="text"
                  value={settingsDraft.helpDeskSubtitle || ""}
                  onChange={(e) => handleSettingChange("helpDeskSubtitle", e.target.value)}
                  placeholder="Need immediate assistance with a routine issue or have technical questions?"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                />
              </SettingField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/40">
              {/* Telegram Channel */}
              <SettingField
                label="Telegram Community Group Link"
                description="Full link or invite URL for student community discussion."
              >
                <div className="relative">
                  <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500" />
                  <input
                    type="text"
                    value={settingsDraft.telegramLink || ""}
                    onChange={(e) => handleSettingChange("telegramLink", e.target.value)}
                    placeholder="https://t.me/diusync"
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </div>
              </SettingField>

              <SettingField
                label="Telegram Card Description"
                description="Card text describing the Telegram channel."
              >
                <input
                  type="text"
                  value={settingsDraft.telegramText || ""}
                  onChange={(e) => handleSettingChange("telegramText", e.target.value)}
                  placeholder="Join our DIU student discussion group for routine announcements..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                />
              </SettingField>

              {/* WhatsApp Helpline */}
              <SettingField
                label="WhatsApp Helpline Number or Link"
                description="Full wa.me link or phone number with country code (+8801...)."
              >
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber || ""}
                    onChange={(e) => handleSettingChange("whatsappNumber", e.target.value)}
                    placeholder="+8801700000000 or https://wa.me/..."
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </div>
              </SettingField>

              <SettingField
                label="WhatsApp Card Description"
                description="Card text describing the WhatsApp helpline."
              >
                <input
                  type="text"
                  value={settingsDraft.whatsappText || ""}
                  onChange={(e) => handleSettingChange("whatsappText", e.target.value)}
                  placeholder="Fast support for missing room numbers, teacher conflicts, and CR verification."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                />
              </SettingField>

              {/* Maintainer Desk Email */}
              <SettingField
                label="Maintainer Desk Email"
                description="Email address students and CRs copy when clicking 'Copy Support Email'."
              >
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-500" />
                  <input
                    type="email"
                    value={settingsDraft.supportEmail || ""}
                    onChange={(e) => handleSettingChange("supportEmail", e.target.value)}
                    placeholder="support@diusync.com"
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </div>
              </SettingField>

              {/* Bug Reporter Link */}
              <SettingField
                label="Bug Reporter Link"
                description="Internal path (e.g. /bug) or external URL for reporting parsing bugs."
              >
                <div className="relative">
                  <Bug className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-500" />
                  <input
                    type="text"
                    value={settingsDraft.bugReportLink || ""}
                    onChange={(e) => handleSettingChange("bugReportLink", e.target.value)}
                    placeholder="/bug"
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </div>
              </SettingField>

              <div className="sm:col-span-2">
                <SettingField
                  label="Bug Reporter Card Description"
                  description="Card text explaining when students should report a parser glitch."
                >
                  <input
                    type="text"
                    value={settingsDraft.bugReportText || ""}
                    onChange={(e) => handleSettingChange("bugReportText", e.target.value)}
                    placeholder="Encountered an algorithmic routine parsing glitch? Submit detailed logs directly."
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </SettingField>
              </div>
            </div>
          </Card>

          {/* Card 2: "Voice Matters" Feedback CTA Banner */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm sm:text-base">
                  &ldquo;Your Voice Matters&rdquo; Feedback CTA Banner
                </h3>
                <p className="text-xs text-muted-foreground">
                  The prominent banner placed right above the FAQs asking students for their feedback.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingField
                label="Banner Badge Label"
                description="Small pill badge text at the top of the banner."
              >
                <input
                  type="text"
                  value={settingsDraft.bannerBadge || ""}
                  onChange={(e) => handleSettingChange("bannerBadge", e.target.value)}
                  placeholder="Your Voice Matters"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
                />
              </SettingField>

              <SettingField
                label="Banner Action Button Label"
                description="Text shown on the button that opens the feedback modal."
              >
                <input
                  type="text"
                  value={settingsDraft.bannerButtonText || ""}
                  onChange={(e) => handleSettingChange("bannerButtonText", e.target.value)}
                  placeholder="Leave Your Feedback"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
                />
              </SettingField>

              <div className="sm:col-span-2">
                <SettingField
                  label="Banner Main Heading"
                  description="Main headline asking students for suggestions."
                >
                  <input
                    type="text"
                    value={settingsDraft.bannerHeading || ""}
                    onChange={(e) => handleSettingChange("bannerHeading", e.target.value)}
                    placeholder="Have a thought or suggestion for DIU Sync?"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-bold"
                  />
                </SettingField>
              </div>

              <div className="sm:col-span-2">
                <SettingField
                  label="Banner Subtitle / Description"
                  description="Short supportive sentence explaining how feedback helps DIU students."
                >
                  <input
                    type="text"
                    value={settingsDraft.bannerSubtitle || ""}
                    onChange={(e) => handleSettingChange("bannerSubtitle", e.target.value)}
                    placeholder="Click below to share your review. It takes less than 60 seconds and helps thousands of DIU students!"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                  />
                </SettingField>
              </div>
            </div>
          </Card>

          {/* Card 3: Hero Section & Display Metrics */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <Star className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm sm:text-base">
                  Hero Section &amp; Public Display Metrics
                </h3>
                <p className="text-xs text-muted-foreground">
                  Customize the page title, hero badge, and live performance metrics.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingField
                label="Page Main Title"
                description="Hero headline shown at the top of /feedback."
              >
                <input
                  type="text"
                  value={settingsDraft.pageTitle || ""}
                  onChange={(e) => handleSettingChange("pageTitle", e.target.value)}
                  placeholder="Support & Community Feedback"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-bold"
                />
              </SettingField>

              <SettingField
                label="Hero Badge Label"
                description="Small pill badge with live pulsing beacon at top of hero."
              >
                <input
                  type="text"
                  value={settingsDraft.heroBadge || ""}
                  onChange={(e) => handleSettingChange("heroBadge", e.target.value)}
                  placeholder="Community Voice & Support Desk"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
                />
              </SettingField>

              <div className="sm:col-span-2">
                <SettingField
                  label="Hero Subtitle / Description"
                  description="Introductory explanation under the hero title."
                >
                  <textarea
                    rows={2}
                    value={settingsDraft.pageSubtitle || ""}
                    onChange={(e) => handleSettingChange("pageSubtitle", e.target.value)}
                    placeholder="Have a brilliant suggestion, routine correction, or feature request? Leave your review below or get in touch with our student support maintainers."
                    className="w-full rounded-xl border border-border bg-background p-3 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs leading-relaxed"
                  />
                </SettingField>
              </div>

              <SettingField
                label="Hero CTA Button Label"
                description="Primary action button label in hero section."
              >
                <input
                  type="text"
                  value={settingsDraft.heroCtaText || ""}
                  onChange={(e) => handleSettingChange("heroCtaText", e.target.value)}
                  placeholder="Leave Your Feedback"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold"
                />
              </SettingField>

              <SettingField
                label="Response Speed Metric Badge"
                description="Average response time metric displayed in the stats row."
              >
                <input
                  type="text"
                  value={settingsDraft.responseTimeText || ""}
                  onChange={(e) => handleSettingChange("responseTimeText", e.target.value)}
                  placeholder="< 2 Hours"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold text-primary"
                />
              </SettingField>

              <SettingField
                label="Student Satisfaction Metric"
                description="Optional custom satisfaction percentage (e.g. 98%). Leave blank to compute live."
              >
                <input
                  type="text"
                  value={settingsDraft.satisfactionRateText || ""}
                  onChange={(e) => handleSettingChange("satisfactionRateText", e.target.value)}
                  placeholder="98%"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-semibold text-emerald-500"
                />
              </SettingField>
            </div>
          </Card>

          {/* Card 4: Community Reviews Wall Settings */}
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm sm:text-base">
                  Community Reviews Wall Headings
                </h3>
                <p className="text-xs text-muted-foreground">
                  Headings for the approved feedbacks wall.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SettingField
                label="Reviews Wall Title"
                description="Section title displayed right below hero."
              >
                <input
                  type="text"
                  value={settingsDraft.reviewsWallTitle || ""}
                  onChange={(e) => handleSettingChange("reviewsWallTitle", e.target.value)}
                  placeholder="Community Reviews & Suggestions"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-bold"
                />
              </SettingField>

              <SettingField
                label="Reviews Wall Subtitle"
                description="Supportive subtitle displayed above review filter tabs."
              >
                <input
                  type="text"
                  value={settingsDraft.reviewsWallSubtitle || ""}
                  onChange={(e) => handleSettingChange("reviewsWallSubtitle", e.target.value)}
                  placeholder="Real feedback from DIU students, CRs, and faculty members across all departments."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
                />
              </SettingField>
            </div>
          </Card>

          {/* Sticky / Fixed Bottom Save Action Bar */}
          <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {dirtySettings ? (
                <span className="text-amber-500 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  You have unsaved changes
                </span>
              ) : (
                <span className="text-emerald-500 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  All settings are in sync with live page
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleResetSettings}
                className="px-3.5 py-2 rounded-xl border border-border bg-secondary/60 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Defaults</span>
              </button>

              <button
                type="button"
                disabled={savingSettings || !dirtySettings}
                onClick={handleSaveSettings}
                className="px-5 py-2 rounded-xl bg-primary text-xs sm:text-sm font-bold text-primary-foreground hover:opacity-90 transition-all shadow-md shadow-primary/20 disabled:opacity-50 flex items-center gap-2"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Settings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reply Modal Popup Dialog */}
      {replyingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-card p-6 border border-border shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Reply to {replyingItem.name}
              </h3>
              <button
                onClick={() => setReplyingItem(null)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-secondary/40 border border-border/40 text-xs space-y-1">
              <p className="font-bold text-foreground">{replyingItem.title}</p>
              <p className="text-muted-foreground italic line-clamp-3">
                &ldquo;{replyingItem.message}&rdquo;
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Official Admin Response
              </label>
              <textarea
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a helpful response or acknowledge their suggestion/bug report..."
                className="w-full rounded-xl border border-border bg-background p-3 text-xs focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <AdminButton variant="ghost" onClick={() => setReplyingItem(null)}>
                Cancel
              </AdminButton>
              <AdminButton
                onClick={handleSendReply}
                disabled={!replyText.trim()}
                className="bg-primary text-primary-foreground font-semibold"
              >
                Publish Response
              </AdminButton>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
