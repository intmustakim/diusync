"use client";

import { useMemo, useState } from "react";
import { formatTime, timeToMinutes, dayIndex } from "@/lib/normalize";
import type { ClassEntry, Teacher } from "@/lib/types";

import { MapPin, RefreshCw, Coffee, Download, Settings, ChevronRight, BookOpen } from "lucide-react";
import { RelaxMascot } from "./RelaxMascot";
import { RoutineGrid } from "@/components/RoutineGrid"; 
import { motion, AnimatePresence } from "framer-motion";
import { TeacherProfilePopup } from "./TeacherProfilePopup";
import { renderRoutinePoster } from "@/lib/poster";

function groupByDay(classes: ClassEntry[]) {
  const groups = new Map<string, ClassEntry[]>();
  for (const entry of classes) {
    const key = String(entry.day);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()]
    .sort((a, b) => dayIndex(a[0]) - dayIndex(b[0]))
    .map(([day, items]) => ({
      day,
      items: items.sort(
        (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
      ),
    }));
}

const ACCENT_COLORS = [
  "bg-pink-500",
  "bg-violet-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
];

const GRADIENTS = [
  "from-pink-500 to-rose-500",
  "from-violet-500 to-purple-500",
  "from-blue-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
];

export function MyRoutineView({
  classes,
  subtitle,
  departmentId,
  batch,
  section,
  semester,
  effectiveFrom,
  teachers,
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
  onRefresh?: () => void;
  onSettings?: () => void;
}) {
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [selectedTeacher, setSelectedTeacher] = useState<{ initials: string, color: string, departmentId?: string } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const canvas = await renderRoutinePoster({
        classes,
        batch: batch || "",
        section: section || "",
        semester,
        university: "DIUSync",
        department: subtitle,
        motto: "Commit to Excellence",
        notice: "",
        effectiveFrom,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `routine-${batch || 'my'}-${section || 'routine'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to download routine", err);
    } finally {
      setIsDownloading(false);
    }
  };
  
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(today);

  const dateStrip = useMemo(() => {
    const dates = [];
    const current = new Date(today);
    current.setDate(current.getDate() - 2);
    
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [today.getTime()]); 

  const selectedDayName = selectedDate.toLocaleDateString("en-US", { weekday: "long" });
  
  const dailyClasses = useMemo(() => {
    return classes
      .filter((entry) => String(entry.day) === selectedDayName)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [classes, selectedDayName]);

  const dailyWithBreaks = useMemo(() => {
    const result: any[] = [];
    for (let i = 0; i < dailyClasses.length; i++) {
      result.push({ type: 'class', data: dailyClasses[i] });
      
      if (i < dailyClasses.length - 1) {
        const currentEnd = timeToMinutes(dailyClasses[i].endTime);
        const nextStart = timeToMinutes(dailyClasses[i+1].startTime);
        const gap = nextStart - currentEnd;
        if (gap >= 60) {
          result.push({
            type: 'break',
            start: dailyClasses[i].endTime,
            end: dailyClasses[i+1].startTime,
            duration: `${Math.floor(gap/60)}h ${gap%60 > 0 ? gap%60 + 'm' : ''}`
          });
        }
      }
    }
    return result;
  }, [dailyClasses]);

  return (
    <div className="w-full max-w-5xl mx-auto min-h-screen pb-24 font-sans relative overflow-hidden bg-background">
      <div className="relative z-10" id="routine-capture-area">
        {/* Modern Glassmorphic Header */}
        <header className="sticky top-0 z-40 bg-background/60 backdrop-blur-2xl border-b border-border/20 px-5 pt-8 pb-4 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
                My Routine
                {semester && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wider">
                    {semester}
                  </span>
                )}
              </h1>
              <p className="text-sm text-muted-foreground mt-1 font-medium">{subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={onRefresh}
                className="w-10 h-10 rounded-full bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground transition-colors active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button 
                onClick={onSettings}
                className="w-10 h-10 rounded-full bg-secondary/50 hover:bg-secondary flex items-center justify-center text-muted-foreground transition-colors active:scale-95"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Animated Segmented Control */}
          <div className="mt-6 flex items-center gap-2 bg-secondary/30 p-1.5 rounded-2xl w-full max-w-sm">
            {(["daily", "weekly"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setMode(tab)}
                className="relative flex-1 py-2.5 text-sm font-bold rounded-xl transition-colors z-10 capitalize"
              >
                {mode === tab && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-background shadow-sm rounded-xl border border-border/30"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className={`relative z-20 ${mode === tab ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"}`}>
                  {tab}
                </span>
              </button>
            ))}
          </div>
        </header>

        {mode === "daily" && (
          <AnimatePresence mode="wait">
            <motion.div
              key="daily-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {/* Minimalist Date Strip */}
              <div className="px-5 mb-8">
                <div className="flex justify-start md:justify-center items-center gap-4 overflow-x-auto pb-4 snap-x scrollbar-hide">
                  {dateStrip.map((d, i) => {
                    const isSelected = d.toDateString() === selectedDate.toDateString();
                    const dayNum = d.getDate();
                    const dayStr = d.toLocaleDateString("en-US", { weekday: "short" }).charAt(0);
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDate(d)}
                        className={`flex-shrink-0 snap-center flex flex-col items-center justify-center w-12 h-16 rounded-full transition-all duration-300 relative group`}
                      >
                        {isSelected && (
                          <motion.div 
                            layoutId="dateHighlight"
                            className="absolute inset-0 bg-primary/10 rounded-full border border-primary/20"
                          />
                        )}
                        <span className={`text-xs font-bold mb-1 relative z-10 ${isSelected ? "text-primary" : "text-muted-foreground"}`}>{dayStr}</span>
                        <span className={`text-lg font-black leading-none relative z-10 ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>{dayNum}</span>
                        
                        {/* Dot indicator for today */}
                        {d.toDateString() === today.toDateString() && !isSelected && (
                          <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-primary/50" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Schedule Header */}
              <div className="px-5 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold text-foreground">Today's Timeline</h2>
                    {effectiveFrom && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 font-medium flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 animate-pulse" />
                        Effective: {effectiveFrom}
                      </p>
                    )}
                  </div>
                  <button 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50 text-xs font-bold"
                  >
                    {isDownloading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    Save Poster
                  </button>
                </div>
              </div>

              {/* Classes List - Vertical Timeline Style */}
              <div className="px-5">
                {dailyWithBreaks.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-12 text-center"
                  >
                    <RelaxMascot />
                    <h3 className="text-xl font-black text-foreground mt-6 tracking-tight">It's your off day!</h3>
                    <p className="text-sm text-muted-foreground mt-2 font-medium">No classes scheduled for today. Take a breather.</p>
                  </motion.div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {dailyWithBreaks.map((item, idx) => {
                      if (item.type === 'break') {
                        return (
                          <div key={`break-${idx}`} className="flex items-center gap-4 py-3 pl-4 relative group">
                            {/* Dotted connection line */}
                            <div className="absolute left-[29px] top-0 bottom-0 border-l-2 border-dashed border-border/40 -z-10 group-hover:border-primary/20 transition-colors" />
                            <div className="w-8 h-8 rounded-full bg-secondary/80 backdrop-blur-sm border border-border/50 flex items-center justify-center shrink-0">
                               <Coffee className="w-3.5 h-3.5 text-muted-foreground" />
                            </div>
                            <div className="flex-1 border-b border-dashed border-border/40 pb-2">
                               <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase">Break • {item.duration}</p>
                            </div>
                          </div>
                        );
                      }

                      const entry = item.data as ClassEntry;
                      const cIndex = idx % ACCENT_COLORS.length;
                      const accentColor = ACCENT_COLORS[cIndex];
                      const gradient = GRADIENTS[cIndex];

                      return (
                        <motion.div 
                          key={entry.id} 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex gap-4 group"
                        >
                          {/* Timeline Time Indicators */}
                          <div className="flex flex-col items-end justify-between py-4 min-w-[50px] shrink-0">
                            <span className="text-[11px] font-extrabold text-foreground">{formatTime(entry.startTime)}</span>
                            <div className="w-px h-full bg-border/40 my-2 mx-auto" />
                            <span className="text-[11px] font-extrabold text-muted-foreground">{formatTime(entry.endTime)}</span>
                          </div>

                          {/* Class Card */}
                          <div className="flex-1 relative overflow-hidden rounded-[24px] bg-card/40 backdrop-blur-xl border border-border/40 hover:border-border/80 transition-colors shadow-sm hover:shadow-md">
                            {/* Accent Line */}
                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentColor}`} />
                            
                            <div className="p-4 sm:p-5 flex flex-col h-full pl-6">
                              <div className="flex justify-between items-start gap-3">
                                <div>
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <span className="bg-secondary px-2 py-0.5 rounded text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                      {entry.courseCode}
                                    </span>
                                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                                      <BookOpen className="w-3 h-3" />
                                      {entry.batch}-{entry.section}{entry.labSection ? `(${entry.labSection})` : ''}
                                    </span>
                                  </div>
                                  <h3 className="text-[15px] sm:text-base font-black text-foreground leading-snug line-clamp-2">
                                    {entry.courseName || entry.courseCode}
                                  </h3>
                                </div>
                              </div>
                              
                              <div className="flex items-center justify-between mt-4">
                                <div className="flex items-center gap-1.5 flex-shrink-0 bg-background/50 px-2.5 py-1.5 rounded-xl border border-border/30">
                                  <MapPin className="w-3.5 h-3.5 text-primary" />
                                  <span className="text-xs font-bold text-foreground">{entry.rawRoom || entry.room}</span>
                                </div>

                                {((entry as any).facultyCode || entry.teacherInitials) && (
                                  <button 
                                    onClick={() => setSelectedTeacher({ initials: (entry as any).facultyCode || entry.teacherInitials, color: gradient, departmentId: entry.department || departmentId })}
                                    className="flex items-center gap-1 hover:bg-secondary/50 px-2 py-1 rounded-lg transition-colors group/teacher"
                                  >
                                    <span className="text-xs font-black text-muted-foreground group-hover/teacher:text-foreground transition-colors uppercase tracking-wider">
                                      {(entry as any).facultyCode || entry.teacherInitials}
                                    </span>
                                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 group-hover/teacher:translate-x-0.5 transition-transform" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {mode === "weekly" && (
          <AnimatePresence mode="wait">
            <motion.div
              key="weekly-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="px-5"
            >
              <div className="mb-5 flex justify-between items-center">
                <h2 className="text-sm font-extrabold text-foreground">Weekly Overview</h2>
                <button 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-50 text-xs font-bold"
                  >
                    {isDownloading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    Save Poster
                </button>
              </div>

              <div className="rounded-[24px] border border-border/40 bg-card/40 backdrop-blur-xl overflow-hidden shadow-sm">
                 <div className="p-3 sm:p-5">
                    <RoutineGrid classes={classes} showSection={false} />
                 </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Teacher Profile Popup */}
      <AnimatePresence>
        {selectedTeacher && teachers && (
          <TeacherProfilePopup 
            teacherInitials={selectedTeacher.initials}
            departmentId={selectedTeacher.departmentId}
            colorClass={selectedTeacher.color}
            teachers={teachers}
            onClose={() => setSelectedTeacher(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
