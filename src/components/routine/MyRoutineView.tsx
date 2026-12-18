"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { formatTime, timeToMinutes } from "@/lib/normalize";
import type { ClassEntry, Teacher } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSiteConfig } from "@/lib/db";
import { useTheme } from "next-themes";
import { renderRoutinePoster } from "@/lib/poster";
import { renderExamRoutinePoster } from "@/lib/exam-routine-poster";
import { TeacherProfilePopup } from "./TeacherProfilePopup";
import { generateICS } from "@/lib/ics";
import "@/app/my-routine/my-routine.css";
import {
  MapPin,
  RefreshCw,
  Clock,
  Users,
  Download,
  Calendar,
  BookOpen,
  ChevronDown,
  Moon,
  ArrowRight,
  User,
  GraduationCap,
  Bell,
  BellOff,
} from "lucide-react";

export function MyRoutineView({
  classes,
  subtitle,
  departmentId,
  batch,
  section,
  semester,
  effectiveFrom,
  teachers,
  isExam,
  examLabel,
  onRefresh,
  onSettings,
}: {
  classes: ClassEntry[];
  subtitle: string;
  departmentId: string;
  batch?: string;
  section?: string;
  semester: string;
  effectiveFrom?: string;
  teachers?: Teacher[];
  isExam?: boolean;
  examLabel?: string;
  onRefresh?: () => void;
  onSettings?: () => void;
}) {
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [selectedTeacher, setSelectedTeacher] = useState<{
    initials: string;
    color: string;
    departmentId?: string;
  } | null>(null);
  const [isDaySelectorOpen, setIsDaySelectorOpen] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncedText, setSyncedText] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return (
        localStorage.getItem("diusync_routine_reminder_30m") === "1" &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!reminderEnabled || classes.length === 0) return;

    const checkUpcoming = () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = new Date();
      const todayKey = now.toISOString().slice(0, 10);
      const todayWeekday = now.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      for (const entry of classes) {
        if (!entry.startTime) continue;
        let matchesToday = false;
        if (entry.date) {
          const parsed = new Date(entry.date);
          if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === todayKey) {
            matchesToday = true;
          }
        } else if (entry.day) {
          matchesToday = String(entry.day).toLowerCase() === todayWeekday;
        }
        if (!matchesToday) continue;

        const startMins = timeToMinutes(entry.startTime);
        if (!Number.isFinite(startMins)) continue;
        const diff = startMins - nowMins;
        if (diff <= 0 || diff > 30) continue;

        const dedupeKey = `diusync_notified_${todayKey}_${entry.id || entry.courseCode}_${entry.startTime}`;
        try {
          if (sessionStorage.getItem(dedupeKey)) continue;
          sessionStorage.setItem(dedupeKey, "1");
        } catch {
          // Ignore storage errors
        }

        const title = `${entry.courseCode || "Class"} in ${diff} min`;
        const body = [
          entry.courseName || "",
          entry.room ? `Room: ${entry.room}` : "",
          entry.teacherInitials || entry.teacher ? `Teacher: ${entry.teacherInitials || entry.teacher}` : "",
        ]
          .filter(Boolean)
          .join(" · ");

        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification(title, {
                body: body || "Starting soon",
                icon: "/icon-192x192.png",
                badge: "/icon-192x192.png",
                tag: dedupeKey,
              })
            )
            .catch(() => {
              new Notification(title, { body: body || "Starting soon", icon: "/icon-192x192.png" });
            });
        } else {
          new Notification(title, { body: body || "Starting soon", icon: "/icon-192x192.png" });
        }
      }
    };

    checkUpcoming();
    const timer = setInterval(checkUpcoming, 30_000);
    return () => clearInterval(timer);
  }, [reminderEnabled, classes]);

  const handleToggleReminder = async () => {
    if (typeof Notification === "undefined") {
      setSyncedText("Notifications not supported on this browser");
      setTimeout(() => setSyncedText(""), 3000);
      return;
    }

    if (reminderEnabled) {
      setReminderEnabled(false);
      try {
        localStorage.removeItem("diusync_routine_reminder_30m");
      } catch {}
      setSyncedText("30-min reminders paused");
      setTimeout(() => setSyncedText(""), 2500);
      return;
    }

    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }

    if (perm === "granted") {
      setReminderEnabled(true);
      try {
        localStorage.setItem("diusync_routine_reminder_30m", "1");
      } catch {}
      setSyncedText("30-min reminders active");
      setTimeout(() => setSyncedText(""), 3000);
    } else {
      setSyncedText("Allow notifications in browser settings");
      setTimeout(() => setSyncedText(""), 3500);
    }
  };

  const handleCalendarSync = () => {
    try {
      const icsContent = generateICS(classes, batch || "My", section || "Routine");
      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `diusync-${isExam ? "exam" : "routine"}-${batch || "my"}-${section || "schedule"}.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setSyncedText("Calendar .ics exported (with 30m alerts)");
      setTimeout(() => setSyncedText(""), 3500);
    } catch (err) {
      console.error("Failed to export calendar", err);
    }
  };

  const { config } = useSiteConfig();
  const { theme, resolvedTheme } = useTheme();
  const activeTheme = resolvedTheme || theme;

  // Determine week days list
  const hasSunday = useMemo(
    () => classes.some((c) => String(c.day).toLowerCase() === "sunday"),
    [classes]
  );
  const hasFriday = useMemo(
    () => classes.some((c) => String(c.day).toLowerCase() === "friday"),
    [classes]
  );

  const weekDays = useMemo(() => {
    if (hasSunday) {
      if (hasFriday) {
        return [
          { name: "Saturday", short: "Sat" },
          { name: "Sunday", short: "Sun" },
          { name: "Monday", short: "Mon" },
          { name: "Tuesday", short: "Tue" },
          { name: "Wednesday", short: "Wed" },
          { name: "Thursday", short: "Thu" },
          { name: "Friday", short: "Fri" },
        ];
      }
      return [
        { name: "Saturday", short: "Sat" },
        { name: "Sunday", short: "Sun" },
        { name: "Monday", short: "Mon" },
        { name: "Tuesday", short: "Tue" },
        { name: "Wednesday", short: "Wed" },
        { name: "Thursday", short: "Thu" },
      ];
    }
    return [
      { name: "Monday", short: "Mon" },
      { name: "Tuesday", short: "Tue" },
      { name: "Wednesday", short: "Wed" },
      { name: "Thursday", short: "Thu" },
      { name: "Friday", short: "Fri" },
      { name: "Saturday", short: "Sat" },
    ];
  }, [hasSunday, hasFriday]);

  // Rolling 6-day window: Today is ALWAYS at 3rd position (index 2)
  // [-2, -1, 0, 1, 2, 3] -> (Today-2, Today-1, Today, Today+1, Today+2, Today+3)
  const weekDateItems = useMemo(() => {
    const now = new Date();
    const offsets = [-2, -1, 0, 1, 2, 3];

    return offsets.map((offset) => {
      const dayDate = new Date(now);
      dayDate.setDate(now.getDate() + offset);
      dayDate.setHours(0, 0, 0, 0);

      const name = dayDate.toLocaleDateString("en-US", { weekday: "long" });
      const short = dayDate.toLocaleDateString("en-US", { weekday: "short" });
      const isToday = offset === 0;

      return {
        name,
        short,
        date: dayDate,
        dayNumber: dayDate.getDate(),
        monthShort: dayDate.toLocaleDateString("en-US", { month: "short" }),
        isToday,
      };
    });
  }, []);

  const todayIndex = useMemo(
    () => weekDateItems.findIndex((d) => d.isToday),
    [weekDateItems]
  );

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(() => {
    return todayIndex !== -1 ? todayIndex : 2;
  });

  // Shortened mobile subtitle (e.g. "Dept of SWE- Fall")
  const mobileSubtitle = useMemo(() => {
    if (!subtitle) return "";
    const lower = subtitle.toLowerCase();
    let deptShort = "";
    if (lower.includes("software engineering") || departmentId?.toLowerCase() === "swe") {
      deptShort = "Dept of SWE";
    } else if (lower.includes("computer science") || departmentId?.toLowerCase() === "cse") {
      deptShort = "Dept of CSE";
    } else if (lower.includes("electrical") || departmentId?.toLowerCase() === "eee") {
      deptShort = "Dept of EEE";
    } else if (lower.includes("food") || departmentId?.toLowerCase() === "fnb" || departmentId?.toLowerCase() === "f-b") {
      deptShort = "Dept of F&B";
    } else if (lower.includes("tourism") || departmentId?.toLowerCase() === "thm") {
      deptShort = "Dept of THM";
    } else if (lower.startsWith("dept")) {
      deptShort = subtitle.replace(/^dept\.?\s+of\s+/i, "Dept of ");
    } else {
      deptShort = subtitle;
    }

    if (semester) {
      return `${deptShort}- ${semester}`;
    }
    return deptShort;
  }, [subtitle, departmentId, semester]);

  // Group classes by each day of week
  const classesByDay = useMemo(() => {
    return weekDateItems.map((item) => {
      return classes
        .filter(
          (c) => String(c.day).toLowerCase() === item.name.toLowerCase()
        )
        .sort(
          (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
        );
    });
  }, [weekDateItems, classes]);

  const selectedDayItem =
    weekDateItems[selectedDayIndex] || weekDateItems[0];
  const currentDayClasses = classesByDay[selectedDayIndex] || [];

  // Find next day with classes for "See [Day]'s classes" button
  const nextDayWithClassIndex = useMemo(() => {
    for (let q = selectedDayIndex + 1; q < weekDateItems.length; q++) {
      if ((classesByDay[q] || []).length > 0) return q;
    }
    for (let q = 0; q < selectedDayIndex; q++) {
      if ((classesByDay[q] || []).length > 0) return q;
    }
    return -1;
  }, [selectedDayIndex, weekDateItems.length, classesByDay]);

  // Compute breaks between consecutive classes
  const timelineItems = useMemo(() => {
    const res: Array<
      | { type: "class"; entry: ClassEntry }
      | { type: "break"; duration: string; text: string }
    > = [];
    for (let i = 0; i < currentDayClasses.length; i++) {
      if (i > 0) {
        const prevEnd = timeToMinutes(currentDayClasses[i - 1].endTime);
        const currStart = timeToMinutes(currentDayClasses[i].startTime);
        const gap = currStart - prevEnd;
        if (gap > 0 && gap < 600) {
          const h = Math.floor(gap / 60);
          const m = gap % 60;
          const dur = (h ? `${h}h ` : "") + (m ? `${m}m` : "");
          res.push({
            type: "break",
            duration: dur.trim(),
            text: `${dur.trim()} break`,
          });
        }
      }
      res.push({ type: "class", entry: currentDayClasses[i] });
    }
    return res;
  }, [currentDayClasses]);

  // Compute summary stats
  const totalDuration = useMemo(() => {
    let mins = 0;
    for (const c of currentDayClasses) {
      const s = timeToMinutes(c.startTime);
      const e = timeToMinutes(c.endTime);
      if (
        e > s &&
        e !== Number.MAX_SAFE_INTEGER &&
        s !== Number.MAX_SAFE_INTEGER
      ) {
        mins += e - s;
      }
    }
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return (h ? `${h}h ` : "") + (m ? `${m}m` : "");
  }, [currentDayClasses]);

  const timeSpan = useMemo(() => {
    if (currentDayClasses.length === 0) return "";
    const first = formatTime(currentDayClasses[0].startTime);
    const last = formatTime(
      currentDayClasses[currentDayClasses.length - 1].endTime
    );
    return `${first} – ${last}`;
  }, [currentDayClasses]);

  // Touch Swipe for Daily view
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.changedTouches[0].clientX;
    touchStartY.current = e.changedTouches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      mode !== "daily" ||
      touchStartX.current === null ||
      touchStartY.current === null
    )
      return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 45) {
      if (dx < 0 && selectedDayIndex < weekDateItems.length - 1) {
        setSelectedDayIndex((prev) => prev + 1);
      } else if (dx > 0 && selectedDayIndex > 0) {
        setSelectedDayIndex((prev) => prev - 1);
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleDayKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      next = Math.min(weekDateItems.length - 1, index + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      next = Math.max(0, index - 1);
    }
    if (next !== -1) {
      e.preventDefault();
      setSelectedDayIndex(next);
    }
  };

  const handleSync = () => {
    setIsSyncing(true);
    setSyncedText("Synced just now");
    if (onRefresh) {
      onRefresh();
    }
    setTimeout(() => {
      setIsSyncing(false);
    }, 700);
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const isExamRoutine = isExam || classes.some((c) => Boolean(c.date));
      let canvas: HTMLCanvasElement;
      if (isExamRoutine) {
        canvas = await renderExamRoutinePoster({
          classes,
          batch: batch || "",
          section: section || "ALL",
          semester,
          university: config?.branding?.university || "DIUSync",
          department: subtitle,
          motto: config?.branding?.motto || "Commit to Excellence",
          notice: config?.routine?.notice || "",
          creditText: config?.branding?.creditText || "",
          logoUrl: "/icon-512x512.png",
          effectiveFrom,
          examTerm: (examLabel as any) || "Exam Routine",
          theme: activeTheme,
        });
      } else {
        canvas = await renderRoutinePoster({
          classes,
          batch: batch || "",
          section: section || "",
          semester,
          university: config?.branding?.university || "DIUSync",
          department: subtitle,
          motto: config?.branding?.motto || "Commit to Excellence",
          notice: config?.routine?.notice || "",
          creditText: config?.branding?.creditText || "",
          logoUrl: "/icon-512x512.png",
          effectiveFrom,
          teacher: !batch ? subtitle : undefined,
        });
      }
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${isExamRoutine ? "exam-routine" : "routine"}-${batch || "my"}-${section || "routine"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to download routine", err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="my-routine-page w-full">
      <div className="w w-full max-w-[1120px] mx-auto px-5">
      <div className="ph">
        <div className="top">
          <div className="top-title-col">
            <span className="pill">
              <span className="pill-desktop">
                {subtitle}
                {semester ? ` · ${semester}` : ""}
                {isExam && examLabel ? ` · ${examLabel}` : ""}
              </span>
              <span className="pill-mobile">{mobileSubtitle}</span>
            </span>
            <h1>
              {isExam
                ? examLabel
                  ? `${examLabel} Routine`
                  : "Exam routine"
                : "My routine"}
            </h1>
            <div className="eff" id="eff" aria-live="polite">
              {effectiveFrom
                ? `Effective from: ${effectiveFrom}`
                : "Current Semester Routine"}
              {syncedText ? ` · ${syncedText}` : ""}
            </div>
          </div>
          <div className="acts">
            <button
              className={cn("btn", isSyncing && "sp")}
              id="rf"
              type="button"
              aria-label="Sync routine"
              title="Sync routine"
              onClick={handleSync}
            >
              <RefreshCw size={18} className="i" strokeWidth={1.7} />
              <span className="lb">Sync</span>
            </button>
            <Link
              href="/batches"
              className="btn"
              aria-label="Switch section"
              title="Switch section"
            >
              <Users size={18} className="i" strokeWidth={1.7} />
              <span className="lb">Section</span>
            </Link>
            <Link
              href="/campus-map"
              className="btn"
              aria-label="Room finder"
              title="Decode classroom or exam room (KT, AB1–AB4)"
            >
              <MapPin size={18} className="i" strokeWidth={1.7} />
              <span className="lb">Rooms</span>
            </Link>
            <button
              className="btn"
              type="button"
              aria-label="Export to Calendar"
              title="Sync to Google / Apple Calendar (.ics with 30m alerts)"
              onClick={handleCalendarSync}
            >
              <Calendar size={18} className="i" strokeWidth={1.7} />
              <span className="lb">Calendar</span>
            </button>
            <button
              className={cn("btn", reminderEnabled && "border-emerald-500/50 text-emerald-500")}
              type="button"
              aria-label="Toggle 30-min reminder"
              title={reminderEnabled ? "30-min reminders active" : "Enable 30-min class/exam reminders"}
              onClick={handleToggleReminder}
            >
              {reminderEnabled ? (
                <Bell size={18} className="i" strokeWidth={1.7} />
              ) : (
                <BellOff size={18} className="i" strokeWidth={1.7} />
              )}
              <span className="lb">{reminderEnabled ? "30m On" : "Remind"}</span>
            </button>
            <button
              className="btn"
              type="button"
              aria-label="Download routine"
              title="Download routine"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <RefreshCw size={18} className="i animate-spin" strokeWidth={1.7} />
              ) : (
                <Download size={18} className="i" strokeWidth={1.7} />
              )}
              <span className="lb">Download</span>
            </button>
          </div>
        </div>

        <div className="seg tabs" id="md" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "daily"}
            onClick={() => setMode("daily")}
          >
            Daily schedule
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "weekly"}
            onClick={() => setMode("weekly")}
          >
            Weekly overview
          </button>
        </div>
      </div>

      <div
        className="bd2"
        id="bd"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {mode === "daily" ? (
          <div className="dl2">
            <div className="side">
              <button
                type="button"
                className="dh"
                id="dh"
                aria-expanded={isDaySelectorOpen}
                aria-controls="ds"
                onClick={() => setIsDaySelectorOpen((prev) => !prev)}
              >
                <span className="dn">{selectedDayItem.dayNumber}</span>
                <span>
                  <span className="dm">{selectedDayItem.monthShort}</span>
                  <span className="dw">
                    {selectedDayItem.name}
                    {selectedDayItem.isToday && (
                      <em className="tdy">Today</em>
                    )}
                    <ChevronDown className="i" strokeWidth={1.7} />
                  </span>
                </span>
              </button>

              {!selectedDayItem.isToday && todayIndex !== -1 && (
                <button
                  type="button"
                  className="tdb"
                  onClick={() => setSelectedDayIndex(todayIndex)}
                >
                  <Calendar className="i" strokeWidth={1.7} />
                  Back to today
                </button>
              )}

              <div
                className="ds"
                id="ds"
                hidden={!isDaySelectorOpen}
                role="group"
                aria-label="Choose a day"
              >
                {weekDateItems.map((item, i) => {
                  const dayClassCount = (classesByDay[i] || []).length;
                  const isSelected = i === selectedDayIndex;
                  return (
                    <button
                      type="button"
                      key={item.name}
                      className="dy"
                      aria-pressed={isSelected}
                      aria-label={`${item.name} ${item.dayNumber} ${item.monthShort}, ${dayClassCount ? `${dayClassCount} ${dayClassCount > 1 ? "classes" : "class"}` : "day off"}`}
                      onClick={() => setSelectedDayIndex(i)}
                      onKeyDown={(e) => handleDayKeyDown(e, i)}
                    >
                      <b>{item.dayNumber}</b>
                      <span>{item.short}</span>
                      <span className="mt5">
                        {dayClassCount
                          ? `${dayClassCount} ${dayClassCount > 1 ? "classes" : "class"}`
                          : "Day off"}
                      </span>
                      {item.isToday && <i title="Today" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="main">
              {currentDayClasses.length > 0 ? (
                <>
                  <div className="sm">
                    <span>
                      <BookOpen className="i" strokeWidth={1.7} />
                      <b>{currentDayClasses.length}</b>{" "}
                      {currentDayClasses.length > 1 ? "classes" : "class"}
                    </span>
                    <span>
                      <Clock className="i" strokeWidth={1.7} />
                      <b>{totalDuration || "0m"}</b> total
                    </span>
                    {timeSpan && (
                      <span>
                        <Calendar className="i" strokeWidth={1.7} />
                        {timeSpan}
                      </span>
                    )}
                  </div>

                  <div className="tlv">
                    {timelineItems.map((item, idx) => {
                      if (item.type === "break") {
                        return (
                          <div key={`break-${idx}`} className="brk">
                            {item.text}
                          </div>
                        );
                      }

                      const entry = item.entry;
                      const formattedStart = formatTime(entry.startTime);
                      const formattedEnd = formatTime(entry.endTime);
                      const startParts = formattedStart.includes(" ")
                        ? formattedStart.split(" ")
                        : [formattedStart, ""];

                      const startMin = timeToMinutes(entry.startTime);
                      const endMin = timeToMinutes(entry.endTime);
                      let durStr = "1h 30m";
                      if (
                        endMin > startMin &&
                        startMin !== Number.MAX_SAFE_INTEGER &&
                        endMin !== Number.MAX_SAFE_INTEGER
                      ) {
                        const diff = endMin - startMin;
                        const h = Math.floor(diff / 60);
                        const m = diff % 60;
                        durStr = (h ? `${h}h ` : "") + (m ? `${m}m` : "");
                      }

                      const teacherInit =
                        (entry as any).facultyCode ||
                        entry.teacherInitials ||
                        entry.teacher;
                      const rawBatch =
                        entry.batch || batch || "All";
                      const rawSec =
                        entry.section || section || "";
                      const batchLabel = `${rawBatch}${rawSec && rawSec !== "ALL" ? `-${rawSec}` : ""}${entry.labSection ? `(${entry.labSection})` : ""}`.replace(
                        /^Batch\s+/i,
                        ""
                      );

                      return (
                        <article className="tk" key={entry.id || idx}>
                          <div className="tmc">
                            <div>
                              <div className="st">
                                {startParts[0]}
                                {startParts[1] && (
                                  <small>{startParts[1]}</small>
                                )}
                              </div>
                              <span className="en">to {formattedEnd}</span>
                            </div>
                            <span className="du">
                              <Clock className="i" strokeWidth={1.7} />
                              {durStr.trim()}
                            </span>
                          </div>
                          <div className="bdy">
                            <span className="cd3">{entry.courseCode}</span>
                            <h3>{entry.courseName || entry.courseCode}</h3>
                            <div className="inf">
                              <div>
                                <small>Room</small>
                                <b>
                                  <MapPin className="i" strokeWidth={1.7} />
                                  {entry.rawRoom || entry.room || "TBA"}
                                </b>
                              </div>
                              <div>
                                <small>Teacher</small>
                                {teacherInit ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedTeacher({
                                        initials: teacherInit,
                                        color: "",
                                        departmentId:
                                          entry.department || departmentId,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 hover:underline cursor-pointer font-semibold"
                                  >
                                    <User className="i" strokeWidth={1.7} />
                                    <span>{teacherInit}</span>
                                  </button>
                                ) : (
                                  <b>
                                    <User className="i" strokeWidth={1.7} />
                                    <span>TBA</span>
                                  </b>
                                )}
                              </div>
                              <div>
                                <small>Batch</small>
                                <b>
                                  <GraduationCap
                                    className="i"
                                    strokeWidth={1.7}
                                  />
                                  <span>{batchLabel}</span>
                                </b>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="off">
                  <span className="ic">
                    <Moon className="i" strokeWidth={1.7} />
                  </span>
                  <h3>Day off</h3>
                  <p>Nothing scheduled. Enjoy the break.</p>
                  {nextDayWithClassIndex !== -1 && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        setSelectedDayIndex(nextDayWithClassIndex)
                      }
                    >
                      See {weekDateItems[nextDayWithClassIndex].name}’s
                      classes
                      <ArrowRight className="i" strokeWidth={1.7} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="wk">
            {weekDateItems.map((item, i) => {
              const dayClasses = classesByDay[i] || [];
              const isToday = item.isToday;
              return (
                <div
                  key={`${item.name}-${item.dayNumber}`}
                  role="button"
                  tabIndex={0}
                  className={cn("wd", isToday && "td")}
                  onClick={() => {
                    setSelectedDayIndex(i);
                    setMode("daily");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedDayIndex(i);
                      setMode("daily");
                    }
                  }}
                >
                  <div className="h">
                    <b>
                      {item.dayNumber}
                      <small>{item.name}</small>
                    </b>
                    <span>
                      {isToday && <em className="tdy">Today</em>}
                      {dayClasses.length > 0
                        ? ` ${dayClasses.length} ${dayClasses.length > 1 ? "classes" : "class"}`
                        : ""}
                    </span>
                  </div>
                  {dayClasses.length > 0 ? (
                    <ul>
                      {dayClasses.map((c, cIdx) => (
                        <li key={c.id || cIdx}>
                          <small>
                            {formatTime(c.startTime)} —{" "}
                            {formatTime(c.endTime)}
                          </small>
                          <b>
                            {c.courseCode} ·{" "}
                            {c.rawRoom || c.room || "TBA"}
                          </b>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="no">
                      <Moon className="i" strokeWidth={1.7} />
                      Day off
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Teacher Profile Popup Modal */}
      {selectedTeacher && (
        <TeacherProfilePopup
          teacherInitials={selectedTeacher.initials}
          departmentId={selectedTeacher.departmentId || departmentId}
          teachers={teachers || []}
          onClose={() => setSelectedTeacher(null)}
        />
      )}
    </div>
    </div>
  );
}
