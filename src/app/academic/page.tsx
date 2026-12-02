"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { Plus, X, Megaphone, ClipboardList } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue } from "firebase/database";
import { AnimatePresence, motion } from "framer-motion";
import { useTrackVisit } from "@/lib/analytics";
import { fetchDbRest } from "@/lib/db";
import { usePersonalization } from "@/hooks/use-personalization";
import { ExamDeadlineModal } from "@/components/academic/ExamDeadlineModal";
import { AnnouncementModal } from "@/components/academic/AnnouncementModal";
import { TaskDetailsModal } from "@/components/academic/TaskDetailsModal";
import { format } from "date-fns";
import { SiteFooter } from "@/components/SiteFooter";
import "./academic.css";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const KIND_MAP: Record<string, [string, string]> = {
  QUIZ: ["Quiz", "#f59e0b"],
  "LAB ASSESSMENT": ["Lab exam", "#f97316"],
  "LAB FINAL": ["Lab exam", "#f97316"],
  "LAB REPORT": ["Lab exam", "#f97316"],
  "LAB PROJECT": ["Lab exam", "#f97316"],
  "LAB TASK": ["Lab exam", "#f97316"],
  MID: ["Midterm", "#2563eb"],
  MIDTERM: ["Midterm", "#2563eb"],
  FINAL: ["Final", "#7c3aed"],
  "MID/FINAL": ["Mid / Final", "#2563eb"],
};

const CR_MSG = "Hi, could you please post our upcoming quizzes and lab exams on DIU Sync?";
const DONE_KEY = "diusync-deadlines-done";

function parseDateStr(s: string): Date {
  if (!s) return new Date();
  const parts = s.split("-");
  if (parts.length === 3) {
    return new Date(+parts[0], +parts[1] - 1, +parts[2]);
  }
  return new Date(s);
}

function getDaysDiff(dateStr: string): number {
  const d = parseDateStr(dateStr);
  d.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

function formatRelativeDays(diff: number): string {
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff > 1) return `In ${diff} days`;
  if (diff === -1) return "Yesterday";
  return `${Math.abs(diff)} days ago`;
}

function timeStringToMinutes(timeStr?: string): number {
  if (!timeStr) return 540; // 9:00 AM
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
  if (!m) return 540;
  let h = parseInt(m[1], 10) % 12;
  const isPM = m[3] ? /PM/i.test(m[3]) : false;
  if (isPM) h += 12;
  const min = parseInt(m[2], 10);
  return h * 60 + min;
}

function generateICS(task: any): string {
  const d = parseDateStr(task.dueDate);
  const a = timeStringToMinutes(task.dueTime);
  const b = a + 90; // 1.5 hr duration
  const pad = (n: number) => ("0" + n).slice(-2);
  const ds = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const tStart = `${pad(Math.floor(a / 60))}${pad(a % 60)}00`;
  const tEnd = `${pad(Math.floor(b / 60))}${pad(b % 60)}00`;
  const summary = `${task.courseCode || ""} ${task.title || ""}`.trim().replace(/[,;]/g, " ");
  const location = (task.room || "").replace(/[,;]/g, " ");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DIU Sync//Academic//EN",
    "BEGIN:VEVENT",
    `UID:diusync-ex-${task.id}@diusync`,
    `DTSTAMP:${ds}T000000`,
    `DTSTART:${ds}T${tStart}`,
    `DTEND:${ds}T${tEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export default function AcademicHub() {
  useTrackVisit();
  const { savedRoutine } = usePersonalization();

  const [activeTab, setActiveTab] = useState<"exams" | "dead" | "ann" | "notes">("exams");
  const [examSub, setExamSub] = useState<"ql" | "mf">("ql");

  const [crStatus, setCrStatus] = useState<"none" | "pending" | "approved">("none");
  const [crData, setCrData] = useState<any>(null);

  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [academicTasks, setAcademicTasks] = useState<any[]>([]);

  // Task Details Modal
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedViewTask, setSelectedViewTask] = useState<any | null>(null);

  // Deadlines Done state
  const [doneDeadlines, setDoneDeadlines] = useState<Record<string, boolean>>({});

  // Toast State
  const [toastMessage, setToastMessage] = useState<string>("");

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(""), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Load done deadlines from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(DONE_KEY);
      if (stored) {
        setDoneDeadlines(JSON.parse(stored));
      }
    } catch (e) {
      console.warn("Failed to read done deadlines from localStorage:", e);
    }
  }, []);

  const toggleDeadlineDone = useCallback((id: string) => {
    setDoneDeadlines((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(DONE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn("Failed to save done deadlines to localStorage:", e);
      }
      return next;
    });
  }, []);

  // Firebase listener for crRequests and academicTasks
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
              const myReq = reqs.find(
                (r) =>
                  (r?.userEmail || r?.email || "").toLowerCase() ===
                  (user.email || "").toLowerCase()
              );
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

  // Filter tasks based on student routine or CR profile
  const filteredTasks = useMemo(() => {
    const filterDept = savedRoutine?.department || crData?.department;
    const filterBatch = savedRoutine?.batch || crData?.batch;
    const filterSection = savedRoutine?.section || crData?.section;

    if (!filterDept || !filterBatch || !filterSection) {
      // If user has not configured routine yet, show all active tasks or empty
      return academicTasks;
    }

    return academicTasks.filter(
      (task) =>
        task.department?.toLowerCase() === filterDept?.toLowerCase() &&
        task.batch?.toLowerCase() === filterBatch?.toLowerCase() &&
        task.section?.toLowerCase() === filterSection?.toLowerCase()
    );
  }, [academicTasks, savedRoutine, crData]);

  // Categorize Tasks
  const { allExamsList, qlExams, mfExams, deadlinesList, announcementsList, sampleNotesList } =
    useMemo(() => {
      const qlTypes = [
        "QUIZ",
        "LAB ASSESSMENT",
        "LAB FINAL",
        "LAB REPORT",
        "LAB PROJECT",
        "LAB TASK",
      ];
      const mfTypes = ["MID", "MIDTERM", "FINAL", "MID/FINAL"];
      const deadlineTypes = ["ASSIGNMENT", "PRESENTATION", "PROJECT"];

      const ql: any[] = [];
      const mf: any[] = [];
      const dead: any[] = [];
      const ann: any[] = [];

      filteredTasks.forEach((t) => {
        const typeUpper = (t.type || "").toUpperCase().trim();
        if (t.type === "ANNOUNCEMENT") {
          ann.push(t);
        } else if (qlTypes.includes(typeUpper)) {
          ql.push(t);
        } else if (mfTypes.includes(typeUpper)) {
          mf.push(t);
        } else if (deadlineTypes.includes(typeUpper)) {
          dead.push(t);
        } else {
          // Default to quiz/lab
          ql.push(t);
        }
      });

      const notes = [
        {
          id: "note-1",
          title: "Structured Programming Lecture Slides & Labs",
          code: "SE121",
          url: "/handnotes",
        },
        {
          id: "note-2",
          title: "Mathematics I Formula Sheet & Limits Summary",
          code: "MAT101",
          url: "/handnotes",
        },
      ];

      return {
        allExamsList: [...ql, ...mf],
        qlExams: ql,
        mfExams: mf,
        deadlinesList: dead,
        announcementsList: ann,
        sampleNotesList: notes,
      };
    }, [filteredTasks]);

  // Counts for main tabs
  const pendingDeadlinesCount = useMemo(() => {
    return deadlinesList.filter((d) => !doneDeadlines[d.id] && getDaysDiff(d.dueDate) >= 0).length;
  }, [deadlinesList, doneDeadlines]);

  const counts = {
    exams: allExamsList.length,
    dead: pendingDeadlinesCount,
    ann: announcementsList.length,
    notes: sampleNotesList.length,
  };

  // Calendar Download
  const handleDownloadICS = (task: any) => {
    try {
      const icsData = generateICS(task);
      const blob = new Blob([icsData], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(task.courseCode || "exam").toLowerCase()}-exam.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 500);
      showToast("Calendar file downloaded");
    } catch (e) {
      console.warn("Failed to generate .ics file:", e);
      showToast("Could not download calendar file");
    }
  };

  // Copy CR Message
  const handleCopyCRMessage = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(CR_MSG)
        .then(() => {
          showToast("Message copied. Send it to your CR.");
        })
        .catch(() => {
          showToast("Could not copy the message");
        });
    }
  };

  // Displayed exams based on sub-filter
  const currentExams = examSub === "ql" ? qlExams : mfExams;
  const activeExams = currentExams.filter((e) => getDaysDiff(e.dueDate) >= 0);
  const pastExams = currentExams.filter((e) => getDaysDiff(e.dueDate) < 0);

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* Hidden Inline SVG Icon Sprites for exact matching */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden="true">
        <defs>
          <symbol id="book" viewBox="0 0 24 24">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5" />
          </symbol>
          <symbol id="clock" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </symbol>
          <symbol id="door" viewBox="0 0 24 24">
            <path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" />
          </symbol>
          <symbol id="user" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </symbol>
          <symbol id="chk2" viewBox="0 0 24 24">
            <path d="M20 6 9 17l-5-5" />
          </symbol>
          <symbol id="pin2" viewBox="0 0 24 24">
            <path d="M12 17v5M9 10.8V4h6v6.8l2 3.2H7z" />
          </symbol>
          <symbol id="cal4" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4" />
          </symbol>
          <symbol id="file" viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6" />
          </symbol>
          <symbol id="arr" viewBox="0 0 24 24">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </symbol>
          <symbol id="copy" viewBox="0 0 24 24">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </symbol>
        </defs>
      </svg>

      <main id="top" className="flex-1 w-full pb-16">
        <div className="w">
          {/* Header */}
          <div className="ah-h">
            <span className="ah-ey">
              <svg className="i">
                <use href="#book" />
              </svg>
              Academic notices
            </span>
            <h1>
              Academic <mark>Hub</mark>
            </h1>
            <p className="ah-ld">
              Upcoming class tests, quizzes, lab submissions and official CR announcements.
            </p>
          </div>

          {/* Main Tabs */}
          <div className="ah-tabs" role="group" aria-label="Sections">
            <button
              type="button"
              data-t="exams"
              aria-pressed={activeTab === "exams"}
              onClick={() => setActiveTab("exams")}
            >
              Exams<em>{counts.exams}</em>
            </button>
            <button
              type="button"
              data-t="dead"
              aria-pressed={activeTab === "dead"}
              onClick={() => setActiveTab("dead")}
            >
              Deadlines<em>{counts.dead}</em>
            </button>
            <button
              type="button"
              data-t="ann"
              aria-pressed={activeTab === "ann"}
              onClick={() => setActiveTab("ann")}
            >
              CR announcements<em>{counts.ann}</em>
            </button>
            <button
              type="button"
              data-t="notes"
              aria-pressed={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
            >
              Academic notes<em>{counts.notes}</em>
            </button>
          </div>

          {/* Exam Sub-Tabs (shown only on Exams tab) */}
          {activeTab === "exams" && (
            <div className="ah-sub" role="group" aria-label="Exam type">
              <button
                type="button"
                data-s="ql"
                aria-pressed={examSub === "ql"}
                onClick={() => setExamSub("ql")}
              >
                Quizzes &amp; labs
              </button>
              <button
                type="button"
                data-s="mf"
                aria-pressed={examSub === "mf"}
                onClick={() => setExamSub("mf")}
              >
                Mid / Final
              </button>
            </div>
          )}

          {/* Tab Content Box */}
          <div className="ah-box">
            {/* 1. EXAMS TAB */}
            {activeTab === "exams" && (
              <div>
                {currentExams.length === 0 ? (
                  <div className="ah-em">
                    <svg className="il" viewBox="0 0 190 170" aria-hidden="true">
                      <circle cx="92" cy="88" r="62" fill="#ef4444" fillOpacity=".16" />
                      <rect x="48" y="38" width="76" height="98" rx="14" fill="#1e2a44" />
                      <text
                        x="62"
                        y="68"
                        fontFamily="Inter,Arial"
                        fontWeight="800"
                        fontSize="15"
                        fill="#ef4444"
                      >
                        EXAM
                      </text>
                      <rect x="62" y="80" width="46" height="7" rx="3.5" fill="#14b8a6" />
                      <rect
                        x="62"
                        y="95"
                        width="46"
                        height="7"
                        rx="3.5"
                        fill="#14b8a6"
                        fillOpacity=".8"
                      />
                      <rect
                        x="62"
                        y="110"
                        width="28"
                        height="7"
                        rx="3.5"
                        fill="#14b8a6"
                        fillOpacity=".6"
                      />
                      <path d="M118 108l14-12 10 12-12 22-12 3z" fill="#fbbf24" />
                      <circle cx="132" cy="48" r="26" fill="#14b8a6" />
                      <circle cx="132" cy="48" r="16" fill="none" stroke="#fff" strokeWidth="5" />
                      <path
                        d="M132 40v9l6 4"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <h2>
                      {examSub === "ql" ? "No quizzes or lab exams" : "No mid or final exams"}
                    </h2>
                    <p>
                      Your CR hasn&rsquo;t posted any upcoming{" "}
                      {examSub === "ql" ? "quizzes or lab exams" : "midterm or final exams"} yet. Ask
                      them to add them here.
                    </p>
                    <button type="button" className="ah-bt" onClick={handleCopyCRMessage}>
                      <svg className="i">
                        <use href="#copy" />
                      </svg>
                      Copy a message for my CR
                    </button>
                  </div>
                ) : (
                  <div className="ah-ls">
                    {/* Active Exams */}
                    {activeExams.map((e) => {
                      const d = parseDateStr(e.dueDate);
                      const diff = getDaysDiff(e.dueDate);
                      const isHot = diff >= 0 && diff <= 2;
                      const [label, color] = KIND_MAP[(e.type || "").toUpperCase()] || [
                        "Exam",
                        "#2563eb",
                      ];

                      return (
                        <article
                          key={e.id}
                          className="ah-it cursor-pointer"
                          style={{ "--k": color } as React.CSSProperties}
                          onClick={() => {
                            setSelectedViewTask(e);
                            setIsViewModalOpen(true);
                          }}
                        >
                          <div className="ah-dt">
                            <b>{d.getDate()}</b>
                            <span>{MON[d.getMonth()]}</span>
                            <small>{WD[d.getDay()]}</small>
                          </div>
                          <div className="ah-bd">
                            <div className="ah-tp">
                              <span className="ah-ty">{label}</span>
                              <span className="ah-cd">{e.courseCode}</span>
                              <span className={`ah-rel ${isHot ? "hot" : ""}`}>
                                {formatRelativeDays(diff)}
                              </span>
                            </div>
                            <h3>{e.title}</h3>
                            <div className="ah-mt">
                              <span>
                                <svg className="i">
                                  <use href="#clock" />
                                </svg>
                                {e.dueTime
                                  ? format(new Date(`2000-01-01T${e.dueTime}`), "h:mm a")
                                  : "9:00 AM"}
                              </span>
                              {e.room && (
                                <span>
                                  <svg className="i">
                                    <use href="#door" />
                                  </svg>
                                  {e.room}
                                </span>
                              )}
                              <span>
                                <svg className="i">
                                  <use href="#user" />
                                </svg>
                                {e.authorName ? `CR · ${e.authorName}` : `CR Section ${e.section || ""}`}
                              </span>
                            </div>
                          </div>
                          <div className="ah-ac" onClick={(ev) => ev.stopPropagation()}>
                            <button
                              type="button"
                              className="ah-bt"
                              onClick={() => handleDownloadICS(e)}
                            >
                              <svg className="i">
                                <use href="#cal4" />
                              </svg>
                              Add to calendar
                            </button>
                          </div>
                        </article>
                      );
                    })}

                    {/* Past Exams Section */}
                    {pastExams.length > 0 && (
                      <>
                        <div className="ah-gl">Past</div>
                        {pastExams.map((e) => {
                          const d = parseDateStr(e.dueDate);
                          const diff = getDaysDiff(e.dueDate);
                          const [label, color] = KIND_MAP[(e.type || "").toUpperCase()] || [
                            "Exam",
                            "#2563eb",
                          ];

                          return (
                            <article
                              key={e.id}
                              className="ah-it past cursor-pointer"
                              style={{ "--k": color } as React.CSSProperties}
                              onClick={() => {
                                setSelectedViewTask(e);
                                setIsViewModalOpen(true);
                              }}
                            >
                              <div className="ah-dt">
                                <b>{d.getDate()}</b>
                                <span>{MON[d.getMonth()]}</span>
                                <small>{WD[d.getDay()]}</small>
                              </div>
                              <div className="ah-bd">
                                <div className="ah-tp">
                                  <span className="ah-ty">{label}</span>
                                  <span className="ah-cd">{e.courseCode}</span>
                                  <span className="ah-rel">{formatRelativeDays(diff)}</span>
                                </div>
                                <h3>{e.title}</h3>
                                <div className="ah-mt">
                                  <span>
                                    <svg className="i">
                                      <use href="#clock" />
                                    </svg>
                                    {e.dueTime
                                      ? format(new Date(`2000-01-01T${e.dueTime}`), "h:mm a")
                                      : "9:00 AM"}
                                  </span>
                                  {e.room && (
                                    <span>
                                      <svg className="i">
                                        <use href="#door" />
                                      </svg>
                                      {e.room}
                                    </span>
                                  )}
                                  <span>
                                    <svg className="i">
                                      <use href="#user" />
                                    </svg>
                                    {e.authorName ? `CR · ${e.authorName}` : `CR Section ${e.section || ""}`}
                                  </span>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. DEADLINES TAB */}
            {activeTab === "dead" && (
              <div>
                {deadlinesList.length === 0 ? (
                  <div className="ah-em">
                    <h2>No deadlines</h2>
                    <p>
                      You are all caught up. New assignments and lab submissions will show up here.
                    </p>
                  </div>
                ) : (
                  <div className="ah-ls">
                    {deadlinesList.map((d) => {
                      const dt = parseDateStr(d.dueDate);
                      const diff = getDaysDiff(d.dueDate);
                      const isDone = !!doneDeadlines[d.id];
                      const isPast = diff < 0;
                      const isHot = !isDone && diff >= 0 && diff <= 2;

                      return (
                        <article
                          key={d.id}
                          className={`ah-it ah-dl ${isDone ? "done" : ""} ${
                            isPast && !isDone ? "past" : ""
                          } cursor-pointer`}
                          style={{ "--k": isHot ? "#ef4444" : "#2563eb" } as React.CSSProperties}
                          onClick={() => {
                            setSelectedViewTask(d);
                            setIsViewModalOpen(true);
                          }}
                        >
                          <button
                            type="button"
                            className="ah-ck"
                            aria-pressed={isDone}
                            aria-label="Mark as done"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              toggleDeadlineDone(d.id);
                            }}
                          >
                            <svg className="i">
                              <use href="#chk2" />
                            </svg>
                          </button>
                          <div className="ah-bd">
                            <div className="ah-tp">
                              <span className="ah-cd">{d.courseCode}</span>
                              <span className={`ah-rel ${isHot ? "hot" : ""}`}>
                                Due {formatRelativeDays(diff).toLowerCase()}
                              </span>
                            </div>
                            <h3>{d.title}</h3>
                            {(d.description || d.note) && (
                              <div className="ah-mt">
                                <span>{d.description || d.note}</span>
                              </div>
                            )}
                          </div>
                          <div className="ah-dt" style={{ width: 64 }}>
                            <b style={{ fontSize: 26 }}>{dt.getDate()}</b>
                            <span>{MON[dt.getMonth()]}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. CR ANNOUNCEMENTS TAB */}
            {activeTab === "ann" && (
              <div>
                {announcementsList.length === 0 ? (
                  <div className="ah-em">
                    <h2>No announcements</h2>
                    <p>Official CR announcements for your section will appear here.</p>
                  </div>
                ) : (
                  <div className="ah-ls">
                    {announcementsList.map((a) => {
                      const diff = a.createdAt ? getDaysDiff(a.createdAt) : 0;
                      const initials = (a.authorName || "CR")
                        .split(" ")
                        .map((w: string) => w[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();

                      return (
                        <article
                          key={a.id}
                          className={`ah-an ${a.pinned ? "pin" : ""} cursor-pointer`}
                          onClick={() => {
                            setSelectedViewTask(a);
                            setIsViewModalOpen(true);
                          }}
                        >
                          <div className="ah-ah">
                            <span className="ah-av">{initials}</span>
                            <div>
                              <b>{a.authorName || "Class Representative"}</b>
                              <small>
                                CR · Section {a.section || savedRoutine?.section || "All"} ·{" "}
                                {diff === 0 ? "Today" : formatRelativeDays(diff)}
                              </small>
                            </div>
                            {a.pinned && (
                              <span className="ah-pn">
                                <svg className="i">
                                  <use href="#pin2" />
                                </svg>
                                Pinned
                              </span>
                            )}
                          </div>
                          <p>{a.description || a.title}</p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. ACADEMIC NOTES TAB */}
            {activeTab === "notes" && (
              <div>
                {sampleNotesList.length === 0 ? (
                  <div className="ah-em">
                    <h2>No academic notes</h2>
                    <p>Notes shared by your CR will appear here.</p>
                  </div>
                ) : (
                  <div className="ah-ls">
                    {sampleNotesList.map((n) => (
                      <Link key={n.id} href={n.url} className="ah-nt">
                        <span className="ic">
                          <svg className="i">
                            <use href="#file" />
                          </svg>
                        </span>
                        <div>
                          <b>{n.title}</b>
                          <small>{n.code}</small>
                        </div>
                        <span className="go">
                          <svg className="i" style={{ width: 16, height: 16 }}>
                            <use href="#arr" />
                          </svg>
                        </span>
                      </Link>
                    ))}

                    <Link href="/handnotes" className="ah-nt">
                      <span className="ic">
                        <svg className="i">
                          <use href="#file" />
                        </svg>
                      </span>
                      <div>
                        <b>Browse All DIU Handnotes &amp; Formula Sheets</b>
                        <small>Explore department-wise notes &amp; course documents</small>
                      </div>
                      <span className="go">
                        <svg className="i" style={{ width: 16, height: 16 }}>
                          <use href="#arr" />
                        </svg>
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Floating Action Button for Approved CRs */}
      {crStatus === "approved" && activeTab !== "notes" && (
        <>
          <AnimatePresence>
            {isFabOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsFabOpen(false)}
                className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs"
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
                  className="flex flex-col gap-3 items-end mb-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsFabOpen(false);
                      setIsAnnouncementModalOpen(true);
                    }}
                    className="flex items-center gap-2.5 bg-[var(--card)] text-[var(--fg)] border border-[var(--bd)] px-4 py-2.5 rounded-[12px] font-bold text-xs shadow-md hover:bg-[var(--sub)] cursor-pointer"
                  >
                    <Megaphone className="h-4 w-4 text-[var(--mut)]" />
                    Send Announcement
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFabOpen(false);
                      setIsExamModalOpen(true);
                    }}
                    className="flex items-center gap-2.5 bg-[var(--card)] text-[var(--fg)] border border-[var(--bd)] px-4 py-2.5 rounded-[12px] font-bold text-xs shadow-md hover:bg-[var(--sub)] cursor-pointer"
                  >
                    <ClipboardList className="h-4 w-4 text-[var(--mut)]" />
                    Add Exam / Deadline
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setIsFabOpen(!isFabOpen)}
              className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg border border-[var(--bd)] z-50 relative bg-[var(--pri)] text-[var(--onpri)] hover:opacity-90 cursor-pointer"
              aria-label="Add notice"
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

      {/* CR Modals */}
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

      {/* Task Details Modal */}
      <TaskDetailsModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setTimeout(() => setSelectedViewTask(null), 300);
        }}
        task={selectedViewTask}
        renderFormattedText={(txt: string) => <span>{txt}</span>}
      />

      {/* Toast Notification */}
      <div className={`ah-ts ${toastMessage ? "on" : ""}`} role="status">
        {toastMessage}
      </div>

      <SiteFooter />
    </div>
  );
}
