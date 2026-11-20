"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { 
  Search, LayoutGrid, CloudUpload, BookOpen, Megaphone, MessageSquare, Plus, X, ClipboardList, Trash2, Pencil, ChevronDown, ChevronUp
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue, remove } from "firebase/database";
import { AnimatePresence, motion } from "framer-motion";
import { useTrackVisit } from "@/lib/analytics";
import { fetchDbRest } from "@/lib/db";
import { usePersonalization } from "@/hooks/use-personalization";
import { ExamMascot, DeadlineMascot, AnnouncementMascot, NotesMascot, DoneMascot } from "@/components/academic/Mascots";
import { CRAccessModal } from "@/components/academic/CRAccessModal";
import { ExamDeadlineModal } from "@/components/academic/ExamDeadlineModal";
import { AnnouncementModal } from "@/components/academic/AnnouncementModal";
import { TaskDetailsModal } from "@/components/academic/TaskDetailsModal";
import { format, formatDistanceToNow } from "date-fns";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHeader } from "@/components/shared/PageHeader";

type TabType = "Exams" | "Deadlines" | "CR Announcements" | "Academic Notes";
type ExamFilterType = "Quizzes & Labs" | "Mid/Final";

export default function AcademicHub() {
  useTrackVisit();
  const { savedRoutine, isLoaded: isPersonalizationLoaded } = usePersonalization();
  const [activeTab, setActiveTab] = useState<TabType>("Exams");
  const [examFilter, setExamFilter] = useState<ExamFilterType>("Quizzes & Labs");
  const [crStatus, setCrStatus] = useState<"none" | "pending" | "approved">("none");
  const [crData, setCrData] = useState<any>(null);
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [academicTasks, setAcademicTasks] = useState<any[]>([]);

  // View Task Modal State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedViewTask, setSelectedViewTask] = useState<any | null>(null);

  const tabs: TabType[] = ["Exams", "Deadlines", "CR Announcements", "Academic Notes"];

  useEffect(() => {
    let isActive = true;
    let unsubscribeDb: (() => void) | undefined;
    let tasksSettled = false;

    const applyTasksData = (raw: Record<string, any> | null) => {
      if (!raw) {
        setAcademicTasks([]);
        return;
      }
      const tasks = Object.entries(raw).map(([id, val]: any) => ({ id, ...val }));
      tasks.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
      setAcademicTasks(tasks);
    };

    // Fetch CR status if logged in
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }
      if (user) {
        const requestsRef = ref(db, "crRequests");
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const reqs = Object.values(data) as any[];
              const myReq = reqs.find((r) => r.userEmail === user.email);
              if (myReq) {
                setCrStatus(myReq.status);
                setCrData(myReq);
              } else {
                setCrStatus("none");
                setCrData(null);
              }
            } else {
              setCrStatus("none");
              setCrData(null);
            }
          },
          (err) => {
            console.warn("Academic crRequests listener error:", err);
          }
        );
      } else {
        setCrStatus("none");
        setCrData(null);
      }
    });

    const tryTasksRestFallback = async () => {
      try {
        const restVal = await fetchDbRest<Record<string, any>>("academicTasks", 5000);
        if (!isActive || tasksSettled) return;
        applyTasksData(restVal);
      } catch (err) {
        console.warn("Academic tasks REST fallback failed:", err);
      }
    };

    const tasksFallbackTimer = setTimeout(() => {
      if (!tasksSettled) void tryTasksRestFallback();
    }, 2800);

    // Listen for academic tasks (visible to everyone, logged in or not)
    const tasksRef = ref(db, "academicTasks");
    const unsubscribeTasks = onValue(
      tasksRef,
      (snapshot) => {
        if (!isActive) return;
        tasksSettled = true;
        clearTimeout(tasksFallbackTimer);
        applyTasksData(snapshot.exists() ? snapshot.val() : null);
      },
      (err) => {
        console.warn("Academic tasks listener error, trying REST fallback:", err);
        clearTimeout(tasksFallbackTimer);
        void tryTasksRestFallback();
      }
    );

    return () => {
      isActive = false;
      clearTimeout(tasksFallbackTimer);
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
      unsubscribeTasks();
    };
  }, []);

  // Filter tasks based on saved routine or CR profile, and separate into active and expired
  const { filteredTasks, activeTasks, expiredTasks } = useMemo(() => {
    // Determine the active filter (saved routine or CR data)
    const filterDept = savedRoutine?.department || crData?.department;
    const filterBatch = savedRoutine?.batch || crData?.batch;
    const filterSection = savedRoutine?.section || crData?.section;
    
    if (!filterDept || !filterBatch || !filterSection) {
      return { filteredTasks: [], activeTasks: [], expiredTasks: [] };
    }
    
    const filtered = academicTasks.filter(
      (task) => 
        task.department?.toLowerCase() === filterDept?.toLowerCase() &&
        task.batch?.toLowerCase() === filterBatch?.toLowerCase() &&
        task.section?.toLowerCase() === filterSection?.toLowerCase()
    );

    const now = new Date();
    const active: any[] = [];
    const expired: any[] = [];

    filtered.forEach(task => {
      // Calculate expiration time (if no time provided, default to end of day)
      const expiryDate = new Date(`${task.dueDate}T${task.dueTime || "23:59:59"}`);
      if (expiryDate < now) {
        expired.push(task);
      } else {
        active.push(task);
      }
    });

    return { filteredTasks: filtered, activeTasks: active, expiredTasks: expired };
  }, [academicTasks, savedRoutine, crData]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full">
        <div className="w">
          <PageHeader
            eyebrow="Academic notices"
            eyebrowIcon={BookOpen}
            title="Academic Hub"
            description="Upcoming class tests, quizzes, lab submissions, and official CR announcements."
          />

          {/* Not saved routine state */}
          {isPersonalizationLoaded && !savedRoutine && !crData && (
             <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 mt-6 mb-6 flex flex-col items-center text-center shadow-xs">
               <div className="w-12 h-12 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center text-[var(--fg)] mb-3">
                 <BookOpen className="w-6 h-6" />
               </div>
               <h3 className="font-bold text-[var(--fg)] text-base font-display">Save your routine first</h3>
               <p className="text-xs text-[var(--muted)] mt-1 max-w-sm">
                 To view exams, deadlines, and announcements for your specific section, please save your class routine first.
               </p>
             </div>
          )}

          {/* Segmented Tabs */}
          <div className="mt-6 flex bg-[var(--fld)] p-1 rounded-[10px] border border-[var(--fbd)] gap-1 mb-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap px-4 py-1.5 rounded-[7px] text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab
                    ? "bg-[var(--card)] text-[var(--fg)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 flex flex-col">
            {activeTab === "Exams" && (
              <div className="flex flex-col flex-1">
                <div className="flex gap-2 mb-6">
                  {(["Quizzes & Labs", "Mid/Final"] as ExamFilterType[]).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setExamFilter(filter)}
                      className={`px-3.5 py-1.5 rounded-[7px] text-xs font-semibold transition-colors border cursor-pointer ${
                        examFilter === filter
                          ? "bg-[var(--primary)] text-[var(--on-primary)] border-transparent shadow-xs"
                          : "bg-[var(--card)] text-[var(--muted)] border-[var(--border)] hover:bg-[var(--sub)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

              {examFilter === "Quizzes & Labs" ? (
                activeTasks.filter(t => ["QUIZ", "LAB ASSESSMENT", "LAB FINAL", "LAB REPORT", "LAB PROJECT", "LAB TASK"].includes(t.type)).length > 0 || (crStatus === "approved" && expiredTasks.filter(t => ["QUIZ", "LAB ASSESSMENT", "LAB FINAL", "LAB REPORT", "LAB PROJECT", "LAB TASK"].includes(t.type)).length > 0) ? (
                  <div className="flex flex-col gap-4 mt-2">
                    {/* Active Exams */}
                    {activeTasks.filter(t => ["QUIZ", "LAB ASSESSMENT", "LAB FINAL", "LAB REPORT", "LAB PROJECT", "LAB TASK"].includes(t.type)).map((task) => (
                      <TaskCard 
                        key={task.id} 
                        task={task} 
                        isCR={crStatus === "approved"} 
                        onEdit={(t) => { setEditingTask(t); setIsExamModalOpen(true); }}
                        onClick={(t) => { setSelectedViewTask(t); setIsViewModalOpen(true); }}
                      />
                    ))}
                    
                    {/* Expired Exams (Only for CR) */}
                    {crStatus === "approved" && expiredTasks.filter(t => ["QUIZ", "LAB ASSESSMENT", "LAB FINAL", "LAB REPORT", "LAB PROJECT", "LAB TASK"].includes(t.type)).length > 0 && (
                      <div className="mt-6 opacity-70">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-px bg-border flex-1" />
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Expired</span>
                          <div className="h-px bg-border flex-1" />
                        </div>
                        <div className="flex flex-col gap-4">
                          {expiredTasks.filter(t => ["QUIZ", "LAB ASSESSMENT", "LAB FINAL", "LAB REPORT", "LAB PROJECT", "LAB TASK"].includes(t.type)).map((task) => (
                            <TaskCard 
                              key={task.id} 
                              task={task} 
                              isCR={crStatus === "approved"} 
                              onEdit={(t) => { setEditingTask(t); setIsExamModalOpen(true); }}
                              onClick={(t) => { setSelectedViewTask(t); setIsViewModalOpen(true); }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    mascot={<ExamMascot />}
                    title="No Quizzes or Lab Exams"
                    description="Your CR hasn't posted any upcoming quizzes or lab exams yet. Ask them to add them here."
                    buttonText="Get CR access"
                    crStatus={crStatus}
                  />
                )
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <FeatureCard icon={BookOpen} title="Exam Guidelines" />
                    <FeatureCard icon={Megaphone} title="Exam Notices" />
                    <FeatureCard icon={MessageSquare} title="Exam Assistant" />
                    <FeatureCard icon={LayoutGrid} title="Apply for Exam" />
                  </div>
                  
                  <div className="mt-8 flex flex-col items-center justify-center text-center p-8 bg-secondary/20 rounded-2xl border border-border/50">
                    <DoneMascot />
                    <h3 className="text-lg font-bold">All done for now 😎</h3>
                    <p className="text-sm text-muted-foreground max-w-sm mt-1">
                      No upcoming mid or final exams scheduled. Relax and enjoy your free time!
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "Deadlines" && (
            activeTasks.filter(t => ["ASSIGNMENT", "PRESENTATION", "PROJECT"].includes(t.type)).length > 0 || (crStatus === "approved" && expiredTasks.filter(t => ["ASSIGNMENT", "PRESENTATION", "PROJECT"].includes(t.type)).length > 0) ? (
              <div className="flex flex-col gap-4 mt-2">
                {/* Active Deadlines */}
                {activeTasks.filter(t => ["ASSIGNMENT", "PRESENTATION", "PROJECT"].includes(t.type)).map((task) => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    isCR={crStatus === "approved"} 
                    onEdit={(t) => { setEditingTask(t); setIsExamModalOpen(true); }}
                    onClick={(t) => { setSelectedViewTask(t); setIsViewModalOpen(true); }}
                  />
                ))}
                
                {/* Expired Deadlines (Only for CR) */}
                {crStatus === "approved" && expiredTasks.filter(t => ["ASSIGNMENT", "PRESENTATION", "PROJECT"].includes(t.type)).length > 0 && (
                  <div className="mt-6 opacity-70">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-px bg-border flex-1" />
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Expired</span>
                      <div className="h-px bg-border flex-1" />
                    </div>
                    <div className="flex flex-col gap-4">
                      {expiredTasks.filter(t => ["ASSIGNMENT", "PRESENTATION", "PROJECT"].includes(t.type)).map((task) => (
                        <TaskCard 
                          key={task.id} 
                          task={task} 
                          isCR={crStatus === "approved"} 
                          onEdit={(t) => { setEditingTask(t); setIsExamModalOpen(true); }}
                          onClick={(t) => { setSelectedViewTask(t); setIsViewModalOpen(true); }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                mascot={<DeadlineMascot />}
                title="No Deadlines Yet"
                description="Your CR hasn't posted any upcoming deadlines yet. Ask your CR to add them here."
                buttonText="Get CR access"
                crStatus={crStatus}
              />
            )
          )}

          {activeTab === "CR Announcements" && (
            filteredTasks.filter(t => t.type === "ANNOUNCEMENT").length > 0 ? (
              <div className="flex flex-col gap-4 mt-2">
                {filteredTasks.filter(t => t.type === "ANNOUNCEMENT").sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()).map((task) => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    isCR={crStatus === "approved"} 
                    onEdit={(t) => { setEditingTask(t); setIsAnnouncementModalOpen(true); }}
                    onClick={(t) => { setSelectedViewTask(t); setIsViewModalOpen(true); }}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                mascot={<AnnouncementMascot />}
                title="No Announcements"
                description="Your CR hasn't sent any important announcements yet. Apply for CR access if you don't have one."
                buttonText="Get CR access"
                crStatus={crStatus}
              />
            )
          )}

          {activeTab === "Academic Notes" && (
            <div className="flex flex-col flex-1 relative h-full">
              <div className="flex items-center gap-3 mb-8">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search academic notes..."
                    className="w-full pl-9 pr-4 py-2 bg-secondary/50 border border-border/50 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <button className="h-9 w-9 rounded-full bg-secondary/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground">
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>

              <EmptyState
                mascot={<NotesMascot />}
                title="Register your courses first"
                description="Shared study material is grouped by course. Add the courses you are taking to see shared materials."
                buttonText="Manage courses"
                secondaryButtonText="Browse all notes"
              />

              <Link
                href="/handnotes"
                className="fixed bottom-24 right-5 bg-primary text-primary-foreground hover:bg-primary/90 px-5 py-3 rounded-full font-medium shadow-lg flex items-center gap-2 transition-transform hover:scale-105 z-40"
              >
                <CloudUpload className="h-5 w-5" />
                Share Note
              </Link>
            </div>
          )}
        </div>
        </div>
      </main>

      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />

      {crStatus === "approved" && activeTab !== "Academic Notes" && (
        <>
          <AnimatePresence>
            {isFabOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsFabOpen(false)}
                className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm"
              />
            )}
          </AnimatePresence>
          <div className="fixed bottom-24 right-5 z-50 flex flex-col items-end gap-3">
          <AnimatePresence>
            {isFabOpen && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="flex flex-col gap-4 items-end mb-4"
              >
                <button 
                  onClick={() => {
                    setIsFabOpen(false);
                    setIsAnnouncementModalOpen(true);
                  }}
                  className="group flex items-center gap-2.5 bg-[var(--card)] text-[var(--fg)] border border-[var(--border)] px-4 py-2.5 rounded-[8px] font-bold text-xs shadow-md transition-all hover:bg-[var(--sub)]"
                >
                  <Megaphone className="h-4 w-4 text-[var(--muted)]" />
                  Send Announcement
                </button>
                <button 
                  onClick={() => {
                    setIsFabOpen(false);
                    setIsExamModalOpen(true);
                  }}
                  className="group flex items-center gap-2.5 bg-[var(--card)] text-[var(--fg)] border border-[var(--border)] px-4 py-2.5 rounded-[8px] font-bold text-xs shadow-md transition-all hover:bg-[var(--sub)]"
                >
                  <ClipboardList className="h-4 w-4 text-[var(--muted)]" />
                  Add Exam / Deadline
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            onClick={() => setIsFabOpen(!isFabOpen)}
            className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all border border-[var(--border)] z-50 relative bg-primary text-primary-foreground hover:opacity-90"
          >
            <motion.div
              animate={{ rotate: isFabOpen ? 90 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              {isFabOpen ? <X className="h-5 w-5" /> : <Plus className="h-6 w-6" />}
            </motion.div>
          </button>
        </div>
        </>
      )}
      <ExamDeadlineModal 
        isOpen={isExamModalOpen} 
        onClose={() => {
          setIsExamModalOpen(false);
          setEditingTask(null);
        }}
        department={crData?.department}
        batch={crData?.batch}
        section={crData?.section}
        editTask={editingTask}
      />
      <AnnouncementModal 
        isOpen={isAnnouncementModalOpen}
        onClose={() => {
          setIsAnnouncementModalOpen(false);
          setEditingTask(null);
        }}
        department={crData?.department}
        batch={crData?.batch}
        section={crData?.section}
        editTask={editingTask}
      />
      <TaskDetailsModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setTimeout(() => setSelectedViewTask(null), 300); // Wait for transition
        }}
        task={selectedViewTask}
        renderFormattedText={renderFormattedText}
      />

      <SiteFooter />
    </div>
  );
}

function renderFormattedText(text: string) {
  if (!text) return null;

  // Split by links first to avoid formatting inside URLs
  const linkRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(linkRegex);

  return parts.map((part, index) => {
    if (part.match(linkRegex)) {
      return (
        <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="text-[var(--fg)] underline hover:opacity-80" onClick={(e) => e.stopPropagation()}>
          {part}
        </a>
      );
    }

    const regex = /(```[\s\S]*?```|\*[^*]+\*|_[^_]+_|~[^~]+~|=[^=]+=)/g;
    const tokens = part.split(regex);

    return tokens.map((token, i) => {
      if (token.startsWith('```') && token.endsWith('```')) {
        return <code key={i} className="bg-[var(--sub)] border border-[var(--border)] px-1 py-0.5 rounded-[4px] text-[11px] font-mono whitespace-pre-wrap">{token.slice(3, -3)}</code>;
      }
      if (token.startsWith('*') && token.endsWith('*')) {
        return <strong key={i} className="font-bold text-[var(--fg)]">{token.slice(1, -1)}</strong>;
      }
      if (token.startsWith('_') && token.endsWith('_')) {
        return <em key={i} className="italic">{token.slice(1, -1)}</em>;
      }
      if (token.startsWith('~') && token.endsWith('~')) {
        return <del key={i} className="line-through">{token.slice(1, -1)}</del>;
      }
      if (token.startsWith('=') && token.endsWith('=')) {
        return <mark key={i} className="bg-[var(--sub)] border border-[var(--border)] px-1 rounded-[4px] text-[var(--fg)] font-semibold">{token.slice(1, -1)}</mark>;
      }
      return token;
    });
  });
}

function TaskCard({ task, isCR, onEdit, onClick }: { task: any, isCR?: boolean, onEdit?: (task: any) => void, onClick?: (task: any) => void }) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    await remove(ref(db, `academicTasks/${task.id}`));
  };

  return (
    <div 
      className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-5 shadow-xs hover:border-[var(--fg)]/30 transition-all relative overflow-hidden group cursor-pointer"
      onClick={() => onClick?.(task)}
    >
      {/* Delete Confirmation Overlay */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[var(--bg)]/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 shadow-xl text-center w-full max-w-[320px]"
            >
              <p className="text-sm font-bold text-[var(--fg)] mb-5">Delete this task?</p>
              <div className="flex gap-2.5 justify-center">
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 rounded-[8px] bg-[var(--sub)] border border-[var(--border)] text-[var(--fg)] text-xs font-bold flex-1 hover:bg-[var(--border)] transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-[8px] bg-red-600 text-white text-xs font-bold flex-1 hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-start justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--sub)] text-[var(--fg)] text-[10px] font-bold tracking-wider uppercase">
              {task.type}
            </span>
            <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--card)] text-[var(--muted)] text-[10px] font-bold tracking-wider uppercase">
              {task.courseCode}
            </span>
          </div>
          {task.type !== "ANNOUNCEMENT" && (
            <h3 className="text-sm font-bold text-[var(--fg)]">{task.title}</h3>
          )}
        </div>
        <div 
          className="flex flex-col items-end gap-1.5 shrink-0 text-right"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2">
            {task.type !== "ANNOUNCEMENT" && (
              <div className="bg-[var(--sub)] px-2.5 py-1 rounded-[6px] border border-[var(--border)]">
                <p className="text-xs font-bold text-[var(--fg)]">{format(new Date(task.dueDate), "MMM d, yyyy")}</p>
              </div>
            )}
            {isCR && (
              <div className="flex items-center -ml-1 gap-1">
                <button 
                  onClick={() => onEdit?.(task)}
                  className="p-1 rounded-[6px] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--sub)] transition-colors"
                  title="Edit task"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1 rounded-[6px] text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                  title="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          {task.dueTime && (
            <p className="text-[11px] font-semibold text-[var(--muted)]">
              {format(new Date(`2000-01-01T${task.dueTime}`), "h:mm a")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ 
  mascot, 
  title, 
  description, 
  buttonText,
  secondaryButtonText,
  crStatus
}: { 
  mascot: React.ReactNode, 
  title: string, 
  description: string, 
  buttonText: string,
  secondaryButtonText?: string,
  crStatus?: "none" | "pending" | "approved"
}) {
  const hidePrimaryButton = buttonText === "Get CR access" && crStatus === "approved";

  return (
    <div className="flex flex-col items-center text-center mt-6 p-8 border border-[var(--border)] rounded-[18px] bg-[var(--card)] shadow-xs">
      <div className="mb-2 transform scale-75 sm:scale-90">
        {mascot}
      </div>
      <h3 className="text-lg font-bold tracking-tight mb-1 text-[var(--fg)]">{title}</h3>
      <p className="text-xs text-[var(--muted)] max-w-sm mb-5">
        {description}
      </p>
      <div className="flex flex-col sm:flex-row items-center gap-2.5">
        {!hidePrimaryButton && (
          buttonText === "Get CR access" ? (
            <CRAccessModal>
              <button className="bg-primary text-primary-foreground hover:opacity-90 px-4 py-2 rounded-[8px] font-bold text-xs transition-colors shadow-xs">
                {buttonText}
              </button>
            </CRAccessModal>
          ) : (
            <button className="bg-primary text-primary-foreground hover:opacity-90 px-4 py-2 rounded-[8px] font-bold text-xs transition-colors shadow-xs">
              {buttonText}
            </button>
          )
        )}
        
        {secondaryButtonText && (
          secondaryButtonText === "Browse all notes" ? (
            <Link
              href="/handnotes"
              className="bg-[var(--card)] border border-[var(--border)] text-[var(--fg)] hover:bg-[var(--sub)] px-4 py-2 rounded-[8px] font-bold text-xs transition-colors inline-block"
            >
              {secondaryButtonText}
            </Link>
          ) : (
            <button className="bg-[var(--card)] border border-[var(--border)] text-[var(--fg)] hover:bg-[var(--sub)] px-4 py-2 rounded-[8px] font-bold text-xs transition-colors">
              {secondaryButtonText}
            </button>
          )
        )}
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title }: { icon: any, title: string }) {
  return (
    <button className="flex flex-col items-center justify-center p-5 bg-[var(--card)] border border-[var(--border)] rounded-[18px] hover:border-[var(--fg)]/30 hover:bg-[var(--sub)]/30 transition-all gap-3 shadow-xs">
      <div className="h-10 w-10 rounded-[12px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center text-[var(--fg)]">
        <Icon className="h-4 w-4" />
      </div>
      <span className="text-xs font-bold text-[var(--fg)]">{title}</span>
    </button>
  );
}
