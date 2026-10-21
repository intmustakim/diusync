"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Bell,
  Search,
  Filter,
  RefreshCw,
  Building2,
  FolderOpen,
  Eye,
  FileText,
  Download,
  Info,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Share2,
  Calendar,
  Sparkles,
  ArrowRight,
  ChevronRight,
  X,
} from "lucide-react";
import { useBroadcasts } from "@/lib/db";
import { ref, onValue, set } from "firebase/database";
import { db } from "@/lib/firebase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  cleanNoticeHtml,
  Notice,
  NoticeDetail,
  DEPARTMENTS,
} from "@/lib/notice-utils";
import { toast } from "sonner";

interface CommunityNoticeFeedProps {
  isAdmin?: boolean;
}

export function CommunityNoticeFeed({ isAdmin = false }: CommunityNoticeFeedProps) {
  // Sync broadcasts from Firebase
  const { broadcasts, loading: broadcastsLoading } = useBroadcasts();
  const activeBroadcasts = useMemo(() => broadcasts.filter((b) => b.active), [broadcasts]);

  // Academic notices from DIU CMS API
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [activeTab, setActiveTab] = useState<"all" | "academic" | "broadcasts">("all");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Notice Detail Modal state
  const [selectedNotice, setSelectedNotice] = useState<NoticeDetail | null>(null);
  const [selectedBroadcast, setSelectedBroadcast] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Firebase Realtime Notice Views tracking
  const [firebaseViews, setFirebaseViews] = useState<Record<string, number>>({});

  useEffect(() => {
    const viewsRef = ref(db, "noticeViews");
    const unsub = onValue(
      viewsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setFirebaseViews(snapshot.val());
        }
      },
      (err) => console.warn("Notice views note:", err)
    );
    return () => unsub();
  }, []);

  // Fetch Academic Notices from DIU official CMS
  const fetchNotices = useCallback(async (deptId: string = "") => {
    try {
      const url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice?per_page=40&page=1${
        deptId ? `&department_id=${deptId}` : ""
      }`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch notices");
      const json = await res.json();
      if (json && json.data) {
        setNotices(json.data);
      }
    } catch (e) {
      console.error("DIU notices error:", e);
    } finally {
      setLoadingNotices(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices(departmentId);
  }, [departmentId, fetchNotices]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchNotices(departmentId);
    toast.success("Notices synchronized with DIU Portal");
  };

  // Open Notice Detail Modal
  const handleOpenNoticeDetail = async (notice: Notice) => {
    setLoadingDetail(true);
    setSelectedBroadcast(null);
    setSelectedNotice({
      ...notice,
      article_content: "",
    });
    setIsDetailModalOpen(true);

    // Increment Firebase Realtime View Count
    try {
      const currentViews = firebaseViews[notice.id] || 0;
      set(ref(db, `noticeViews/${notice.id}`), currentViews + 1).catch(console.error);
    } catch (e) {
      console.warn("View tracking error:", e);
    }

    try {
      const res = await fetch(`https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice/${notice.slug}`);
      const json = await res.json();
      if (json && json.data) {
        setSelectedNotice(json.data);
      }
    } catch (e) {
      console.error("Notice detail error:", e);
      toast.error("Could not load notice content from DIU CMS");
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleOpenBroadcastDetail = (broadcast: any) => {
    setSelectedNotice(null);
    setSelectedBroadcast(broadcast);
    setIsDetailModalOpen(true);
  };

  const handleCopyNoticeLink = (slug: string) => {
    if (typeof window !== "undefined") {
      const link = `${window.location.origin}/community/diu-notice?notice=${slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Notice link copied to clipboard");
    }
  };

  // Extract unique categories for filter pills
  const categories = useMemo(() => {
    const setCats = new Set<string>();
    notices.forEach((n) => {
      if (n.notice_category) setCats.add(n.notice_category);
    });
    return Array.from(setCats);
  }, [notices]);

  // Filter Academic Notices
  const filteredNotices = useMemo(() => {
    return notices.filter((n) => {
      if (selectedCategory !== "all" && n.notice_category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inTitle = n.title?.toLowerCase().includes(q);
        const inDept = n.department?.toLowerCase().includes(q);
        const inCat = n.notice_category?.toLowerCase().includes(q);
        if (!inTitle && !inDept && !inCat) return false;
      }
      return true;
    });
  }, [notices, selectedCategory, searchQuery]);

  // Filter Broadcasts
  const filteredBroadcasts = useMemo(() => {
    if (!searchQuery.trim()) return activeBroadcasts;
    const q = searchQuery.toLowerCase().trim();
    return activeBroadcasts.filter(
      (b) => b.title?.toLowerCase().includes(q) || b.message?.toLowerCase().includes(q)
    );
  }, [activeBroadcasts, searchQuery]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto custom-scrollbar p-3 sm:p-6 space-y-4 max-w-5xl mx-auto w-full">
      {/* Live Sync Status Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-amber-500/15 via-primary/10 to-card border border-amber-500/30 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0 border border-amber-500/30 shadow-xs">
              <Bell className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-foreground leading-tight">
                  DIU Official Notice & Broadcast Feed
                </h2>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold">
                  🟢 Live Synced
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Automatically synchronized with DIU Official Notice Portal & DIU Sync Campus Broadcasts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="rounded-xl text-xs font-semibold gap-1.5 h-8 bg-card/80 border-border/70 hover:bg-muted"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`} />
              <span>{isRefreshing ? "Syncing..." : "Sync Now"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs and Controls */}
      <div className="space-y-3">
        {/* Main Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-muted/60 border border-border/60">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "all"
                  ? "bg-card text-foreground shadow-xs border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Updates ({filteredNotices.length + filteredBroadcasts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("academic")}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "academic"
                  ? "bg-card text-foreground shadow-xs border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Academic Notices ({filteredNotices.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("broadcasts")}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === "broadcasts"
                  ? "bg-card text-foreground shadow-xs border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              DIU Sync Alerts ({filteredBroadcasts.length})
            </button>
          </div>
        </div>

        {/* Search & Department Selector Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          {/* Search Box */}
          <div className="sm:col-span-7 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notices by title, department, or keyword..."
              className="pl-10 h-10 text-xs sm:text-sm rounded-xl bg-card border-border/60 focus-visible:ring-primary/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Department Filter Dropdown */}
          <div className="sm:col-span-5 relative">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full appearance-none rounded-xl border border-border/60 bg-card py-2 pl-9 pr-8 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer h-10 truncate"
            >
              <option value="">All Departments & Faculties</option>
              {DEPARTMENTS.map((group) => (
                <optgroup key={group.faculty} label={group.faculty}>
                  {group.depts.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-muted-foreground">
              <Filter className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Category Pills (Horizontal scrollable) */}
        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content List */}
      <div className="space-y-3.5">
        {/* DIU Sync Broadcasts Section (shown in All or Broadcasts tabs) */}
        {(activeTab === "all" || activeTab === "broadcasts") && filteredBroadcasts.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 px-1">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                DIU Sync Broadcast Alerts ({filteredBroadcasts.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {filteredBroadcasts.map((b) => (
                <div
                  key={b.id}
                  onClick={() => handleOpenBroadcastDetail(b)}
                  className="group flex items-start gap-3.5 p-4 rounded-2xl bg-card border border-border/70 hover:border-primary/50 transition-all cursor-pointer shadow-xs hover:shadow-sm"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      b.type === "info"
                        ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                        : b.type === "warning"
                        ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                        : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                    }`}
                  >
                    {b.type === "info" ? (
                      <Info className="h-5 w-5" />
                    ) : b.type === "warning" ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                        {b.title}
                      </h4>
                      <Badge variant="outline" className="text-[10px] font-semibold text-muted-foreground shrink-0">
                        {new Date(b.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {b.message}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all self-center shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Academic Notices Section */}
        {(activeTab === "all" || activeTab === "academic") && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Official Academic Notices ({filteredNotices.length})
                </h3>
              </div>
            </div>

            {loadingNotices ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="h-9 w-9 animate-spin rounded-full border-3 border-primary border-t-transparent mb-3"></div>
                <p className="text-xs font-medium text-muted-foreground">Synchronizing live notices with DIU CMS...</p>
              </div>
            ) : filteredNotices.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl bg-card border border-border/60">
                <FileText className="w-10 h-10 text-muted-foreground/30 mb-2" />
                <p className="text-sm font-bold text-foreground">No notices found</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Try adjusting your search terms or department filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {filteredNotices.map((n) => {
                  const dateParts = n.create_at ? n.create_at.split(" ") : ["", "", ""];
                  const day = dateParts[0] || "";
                  const monthYear = `${dateParts[1] || ""} ${dateParts[2]?.replace(",", "") || ""}`;
                  const liveViews = (n.view_counter || 0) + (firebaseViews[n.id] || 0);

                  return (
                    <div
                      key={n.id}
                      onClick={() => handleOpenNoticeDetail(n)}
                      className="group flex rounded-2xl bg-card border border-border/70 hover:border-primary/50 overflow-hidden cursor-pointer transition-all shadow-xs hover:shadow-sm"
                    >
                      {/* Left Big Date Block */}
                      <div className="flex flex-col items-center justify-center bg-primary/10 group-hover:bg-primary/15 transition-colors px-3.5 py-4 min-w-[76px] sm:min-w-[88px] shrink-0 border-r border-border/40">
                        <span className="text-2xl sm:text-3xl font-extrabold text-primary leading-none mb-1">
                          {day}
                        </span>
                        <span className="text-[10px] sm:text-xs font-bold text-primary/80 text-center leading-tight">
                          {monthYear}
                        </span>
                      </div>

                      {/* Right Notice Information */}
                      <div className="flex flex-col justify-between p-3.5 sm:p-4 flex-1 min-w-0">
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2 mb-2">
                            {n.title}
                          </h4>
                        </div>

                        {/* Metadata Badges */}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1">
                          {n.department && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-muted/60 text-[11px] font-medium truncate max-w-[200px]">
                              <Building2 className="w-3 h-3 text-sky-500 shrink-0" />
                              <span className="truncate">{n.department}</span>
                            </span>
                          )}

                          {n.notice_category && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-muted/60 text-[11px] font-medium">
                              <FolderOpen className="w-3 h-3 text-amber-500 shrink-0" />
                              <span>{n.notice_category}</span>
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground ml-auto shrink-0">
                            <Eye className="w-3.5 h-3.5 text-primary" />
                            <span>{liveViews} views</span>
                          </span>

                          {n.noticeFiles && n.noticeFiles.length > 0 && (
                            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold">
                              📎 {n.noticeFiles.length} {n.noticeFiles.length === 1 ? "File" : "Files"}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Responsive Notice Reader Modal (Light & Dark Mode Perfected) */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto custom-scrollbar p-4 sm:p-6 rounded-3xl border-border/70 bg-card text-foreground">
          {/* Header */}
          <DialogHeader className="space-y-2 pb-2 border-b border-border/50 text-left">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-[11px] font-bold">
                {selectedBroadcast ? "DIU Sync Campus Broadcast" : "Official DIU Notice"}
              </Badge>
              {selectedNotice && selectedNotice.notice_category && (
                <Badge variant="secondary" className="text-[11px] font-semibold">
                  {selectedNotice.notice_category}
                </Badge>
              )}
            </div>
            <DialogTitle className="text-base sm:text-xl font-bold text-foreground leading-snug">
              {selectedBroadcast ? selectedBroadcast.title : selectedNotice?.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
              {selectedNotice?.create_at && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Published: {selectedNotice.create_at}
                </span>
              )}
              {selectedNotice && (
                <span className="flex items-center gap-1 font-semibold text-primary">
                  <Eye className="w-3.5 h-3.5" />
                  {(selectedNotice.view_counter || 0) + (firebaseViews[selectedNotice.id] || 0)} Realtime Views
                </span>
              )}
              {selectedNotice?.department && (
                <span className="flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-sky-500" />
                  {selectedNotice.department}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Modal Body */}
          <div className="py-2 space-y-4">
            {/* If Broadcast: render broadcast body */}
            {selectedBroadcast ? (
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/50">
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
                  {selectedBroadcast.message}
                </p>
                <div className="mt-3 text-xs text-muted-foreground">
                  Broadcasted: {new Date(selectedBroadcast.createdAt).toLocaleString()}
                </div>
              </div>
            ) : loadingDetail ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-primary border-t-transparent mb-3"></div>
                <p className="text-xs font-semibold text-muted-foreground">Loading full notice contents from DIU...</p>
              </div>
            ) : (
              <>
                {/* Cleaned HTML Content Card - Fully Responsive in Light and Dark Mode */}
                <div className="rounded-2xl bg-card p-3 sm:p-5 border border-border/60 shadow-xs overflow-hidden">
                  <div
                    className="notice-article-content prose prose-sm sm:prose-base dark:prose-invert max-w-none text-foreground break-words overflow-x-hidden"
                    dangerouslySetInnerHTML={{
                      __html: cleanNoticeHtml(selectedNotice?.article_content || ""),
                    }}
                  />
                </div>

                {/* Attachments Section */}
                {selectedNotice?.noticeFiles && selectedNotice.noticeFiles.length > 0 && (
                  <div className="rounded-2xl bg-muted/30 p-4 border border-border/60 space-y-2.5">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <span>Attached Documents ({selectedNotice.noticeFiles.length})</span>
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedNotice.noticeFiles.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-card border border-border/50 hover:border-primary/40 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <span className="text-xs font-medium text-foreground truncate">
                              {file.file_title}
                            </span>
                          </div>
                          <a
                            href={file.file_name}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-xs font-bold text-primary transition-colors shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/50">
            <div className="flex items-center gap-2">
              {selectedNotice?.slug && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyNoticeLink(selectedNotice.slug)}
                  className="rounded-xl text-xs font-semibold gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Notice</span>
                </Button>
              )}
              {selectedNotice?.slug && (
                <a
                  href={`https://notice.daffodilvarsity.edu.bd/notice/${selectedNotice.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>DIU Portal</span>
                </a>
              )}
            </div>

            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setIsDetailModalOpen(false)}
              className="rounded-xl text-xs font-bold px-4"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
