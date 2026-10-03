"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Bell, Info, AlertTriangle, CheckCircle2, ArrowLeft, Building2, FolderOpen, Eye, FileText, Download, Filter } from "lucide-react";
import { useBroadcasts } from "@/lib/db";
import { ref, onValue, set } from "firebase/database";
import { db } from "@/lib/firebase";

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Notice {
  id: number;
  title: string;
  slug: string;
  view_counter: number;
  notice_category: string;
  department: string;
  create_at: string;
  noticeFiles: { id: number; file_title: string; file_name: string }[];
}

interface NoticeDetail extends Notice {
  article_content: string;
}

const DEPARTMENTS = [
  {
    faculty: "FSIT",
    depts: [
      { id: "1", label: "Computer Science & Engineering" },
      { id: "2", label: "Software Engineering" },
      { id: "3", label: "Multimedia & Creative Technology" },
      { id: "5", label: "Environmental Science" },
      { id: "6", label: "Computing and Information System" },
      { id: "25", label: "Information Technology & Management" },
      { id: "39", label: "Physical Education & Sports" },
    ]
  },
  {
    faculty: "Engineering",
    depts: [
      { id: "16", label: "Information & Communication Eng." },
      { id: "17", label: "Textile Engineering" },
      { id: "18", label: "Electrical & Electronic Eng." },
      { id: "19", label: "Architecture" },
      { id: "20", label: "Civil Engineering" },
    ]
  },
  {
    faculty: "FBE",
    depts: [
      { id: "7", label: "Business Administration" },
      { id: "8", label: "Management" },
      { id: "9", label: "Real Estate" },
      { id: "10", label: "Tourism & Hospitality" },
      { id: "11", label: "Innovation & Entrepreneurship" },
      { id: "45", label: "Marketing" },
    ]
  },
  {
    faculty: "FHSS",
    depts: [
      { id: "12", label: "English" },
      { id: "13", label: "Law" },
      { id: "14", label: "Journalism & Media" },
      { id: "15", label: "Development Studies" },
      { id: "28", label: "Information Science & Library" },
    ]
  },
  {
    faculty: "Allied Health Sciences",
    depts: [
      { id: "21", label: "Pharmacy" },
      { id: "22", label: "Nutrition and Food Eng." },
      { id: "23", label: "Public Health" },
      { id: "40", label: "Agricultural Science" },
      { id: "48", label: "Fisheries" },
    ]
  },
  {
    faculty: "Other / Admin",
    depts: [
      { id: "4", label: "General Educational Development" },
      { id: "29", label: "Accounts Section" },
      { id: "33", label: "Exam Office" },
      { id: "36", label: "Registrar Office" },
      { id: "38", label: "Transport" },
      { id: "41", label: "DSC Hall" },
    ]
  }
];

export function NotificationsDrawer({ isOpen, onClose }: NotificationsDrawerProps) {
  const { broadcasts, loading: broadcastsLoading } = useBroadcasts();
  const activeBroadcasts = broadcasts.filter((b) => b.active);

  const [activeTab, setActiveTab] = useState<"sync" | "academic">("sync");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loadingNotices, setLoadingNotices] = useState(false);

  const [selectedNotice, setSelectedNotice] = useState<NoticeDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Firebase realtime views
  const [firebaseViews, setFirebaseViews] = useState<Record<string, number>>({});

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      // Listen to notice views
      const viewsRef = ref(db, "noticeViews");
      const unsub = onValue(viewsRef, (snapshot) => {
        if (snapshot.exists()) {
          setFirebaseViews(snapshot.val());
        }
      });
      return () => {
        unsub();
        document.body.style.overflow = "unset";
      };
    } else {
      document.body.style.overflow = "unset";
      setTimeout(() => {
        setActiveTab("sync");
        setSelectedNotice(null);
      }, 300);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeTab === "academic" && !selectedNotice) {
      fetchNotices(departmentId);
    }
  }, [isOpen, activeTab, departmentId]);

  const fetchNotices = async (deptId: string) => {
    setLoadingNotices(true);
    try {
      const url = `https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice?per_page=15&page=1${
        deptId ? `&department_id=${deptId}` : ""
      }`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.data) {
        setNotices(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNotices(false);
    }
  };

  const openNoticeDetail = async (notice: Notice) => {
    setLoadingDetail(true);
    setSelectedNotice({} as NoticeDetail);
    
    // Increment Firebase View
    try {
      const currentViews = firebaseViews[notice.id] || 0;
      set(ref(db, `noticeViews/${notice.id}`), currentViews + 1).catch(console.error);
    } catch (e) {
      console.error("View track error:", e);
    }

    try {
      const res = await fetch(`https://webbackend.daffodilvarsity.edu.bd/api/v1/public/notice/${notice.slug}`);
      const json = await res.json();
      if (json.data) {
        setSelectedNotice(json.data);
      }
    } catch (e) {
      console.error(e);
      setSelectedNotice(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />

          {/* Positioning Container */}
          <div className="fixed inset-0 z-[101] flex flex-col items-center justify-end md:justify-center pointer-events-none p-0 md:p-6">
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="pointer-events-auto relative flex w-full h-full md:h-auto md:max-h-[85vh] md:max-w-xl flex-col bg-background text-foreground md:border border-border shadow-2xl md:rounded-[28px] overflow-hidden"
            >
              {/* Detail View */}
              <AnimatePresence>
                {selectedNotice && (
                  <motion.div
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                    className="absolute inset-0 z-[110] flex flex-col bg-background"
                  >
                {/* Header */}
                <div className="flex items-center gap-4 px-4 py-4 border-b border-border/40">
                  <button
                    onClick={() => setSelectedNotice(null)}
                    className="rounded-full p-2 hover:bg-muted transition"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </button>
                  <h2 className="text-xl font-medium">Notice</h2>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
                  {loadingDetail || !selectedNotice.title ? (
                    <div className="flex justify-center items-center h-40">
                      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                    </div>
                  ) : (
                    <>
                      {/* Top Card */}
                      <div className="rounded-2xl bg-card p-5 border border-border shadow-sm">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                          <span className="flex items-center gap-1.5">
                            <Eye className="h-4 w-4" /> {(selectedNotice.view_counter || 0) + (firebaseViews[selectedNotice.id] || 0)} Views
                          </span>
                          <span className="flex items-center gap-1.5">
                            <FolderOpen className="h-4 w-4" /> {selectedNotice.notice_category}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold leading-tight">
                          {selectedNotice.title}
                        </h3>
                      </div>

                      {/* Content Card */}
                      <div className="rounded-2xl bg-card p-5 border border-border shadow-sm">
                        <div
                          className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-4"
                          dangerouslySetInnerHTML={{ __html: selectedNotice.article_content || "" }}
                        />
                      </div>

                      {/* Attachments */}
                      {selectedNotice.noticeFiles?.length > 0 && (
                        <div className="rounded-2xl bg-card p-5 border border-border shadow-sm mt-4">
                          <h4 className="text-sm font-medium mb-3">Attached File(s)</h4>
                          <div className="flex flex-col gap-3">
                            {selectedNotice.noticeFiles.map((file) => (
                              <div key={file.id} className="flex items-center gap-3">
                                <div className="h-10 w-10 shrink-0 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm truncate">{file.file_title}</p>
                                </div>
                                <a
                                  href={file.file_name}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 text-sm font-medium text-primary hover:text-primary/80 transition"
                                >
                                  <Download className="h-4 w-4" />
                                  Download
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main List Header */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-border/40">
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="rounded-full p-2 hover:bg-muted transition"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <h2 className="text-xl font-medium tracking-wide">Notice Board</h2>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-4 py-4">
            <div className="flex rounded-xl bg-muted p-1 border border-border/50">
              <button
                onClick={() => setActiveTab("sync")}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                  activeTab === "sync"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                DIU Sync
              </button>
              <button
                onClick={() => setActiveTab("academic")}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                  activeTab === "academic"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Academic
              </button>
            </div>
          </div>

          {/* Academic Filters Native Select */}
          {activeTab === "academic" && (
            <div className="px-4 mb-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                  <Filter className="h-4 w-4" />
                </div>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-border bg-card py-2.5 pl-9 pr-10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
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
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
          )}

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto px-4 pb-8">
            <div className="flex flex-col gap-4">
              {activeTab === "sync" ? (
                // DIU Sync Content
                broadcastsLoading ? (
                  <div className="flex h-32 items-center justify-center text-muted-foreground">
                    Loading notifications...
                  </div>
                ) : activeBroadcasts.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center text-muted-foreground">
                    <Bell className="mb-4 h-12 w-12 opacity-20" />
                    <p>No new notifications right now.</p>
                  </div>
                ) : (
                  activeBroadcasts.map((b) => (
                    <div key={b.id} className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                      <div
                        className={`mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
                          b.type === "info"
                            ? "bg-blue-500/10 text-blue-500"
                            : b.type === "warning"
                            ? "bg-amber-500/10 text-amber-500"
                            : "bg-emerald-500/10 text-emerald-500"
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
                      <div>
                        <h4 className="font-bold">{b.title}</h4>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{b.message}</p>
                        <div className="mt-2 text-xs font-medium text-muted-foreground/60">
                          {new Date(b.createdAt).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )
              ) : (
                // Academic Notices Content
                loadingNotices ? (
                  <div className="flex h-32 items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                  </div>
                ) : notices.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center text-muted-foreground">
                    <FileText className="mb-4 h-12 w-12 opacity-20" />
                    <p>No notices found.</p>
                  </div>
                ) : (
                  notices.map((n) => {
                    const dateParts = n.create_at.split(" ");
                    const day = dateParts[0]; 
                    const monthYear = `${dateParts[1]} ${dateParts[2]?.replace(',', '')}`; 

                    return (
                      <div
                        key={n.id}
                        onClick={() => openNoticeDetail(n)}
                        className="flex rounded-2xl bg-card border border-border overflow-hidden cursor-pointer hover:bg-muted/50 transition shadow-sm"
                      >
                        {/* Date Left Box */}
                        <div className="flex flex-col items-center justify-center bg-primary/20 px-4 py-5 min-w-[85px] shrink-0">
                          <span className="text-3xl font-bold text-primary leading-none mb-1">
                            {day}
                          </span>
                          <span className="text-xs font-semibold text-primary/80 text-center leading-tight">
                            {monthYear}
                          </span>
                        </div>

                        {/* Right Content */}
                        <div className="flex flex-col p-4 flex-1 min-w-0">
                          <h4 className="font-semibold leading-snug mb-3 line-clamp-2">
                            {n.title}
                          </h4>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5 truncate">
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{n.department}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              <FolderOpen className="h-3.5 w-3.5" />
                              <span className="truncate max-w-[80px]">{n.notice_category}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <Eye className="h-3.5 w-3.5" />
                              <span>{(n.view_counter || 0) + (firebaseViews[n.id] || 0)}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )
              )}
            </div>
          </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
