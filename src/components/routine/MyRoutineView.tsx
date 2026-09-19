"use client";

import { useMemo, useState } from "react";
import { formatTime, timeToMinutes, dayIndex } from "@/lib/normalize";
import type { ClassEntry, Teacher } from "@/lib/types";

import { MapPin, RefreshCw, Coffee, Download, Settings, ChevronDown } from "lucide-react";
import { RelaxMascot } from "./RelaxMascot";
import { RoutineGrid } from "@/components/RoutineGrid"; 
import { motion, AnimatePresence } from "framer-motion";
import { TeacherProfilePopup } from "./TeacherProfilePopup";
import { renderRoutinePoster } from "@/lib/poster";
import { TypoBackground } from "@/components/ui/TypoBackground";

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
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const dateStrip = useMemo(() => {
    const dates = [];
    const current = new Date(today);
    current.setDate(current.getDate() - 2);
    
    for (let i = 0; i < 6; i++) {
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
    <div className="w-full max-w-3xl mx-auto min-h-screen pb-32 font-sans relative bg-background selection:bg-primary/20">
      
      {/* Super Minimal Header */}
      <header className="px-6 pt-2 pb-4">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
             <span className="text-muted-foreground font-bold tracking-widest uppercase text-[10px]">
               {subtitle} {semester ? `• ${semester}` : ''}
             </span>
             <h1 className="text-[42px] font-black tracking-tighter leading-[0.9] text-foreground">
               Routine
             </h1>
             {effectiveFrom && (
               <span className="text-[11px] font-medium text-muted-foreground mt-1">
                 Effective from: {effectiveFrom}
               </span>
             )}
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={onRefresh}
              className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary active:scale-95 transition-all"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary active:scale-95 transition-all disabled:opacity-50"
            >
              {isDownloading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Minimal Mode Toggle */}
        <div className="mt-8 flex gap-6 border-b border-border/40 pb-4 relative">
          <button
            onClick={() => setMode("daily")}
            className={`text-sm font-black tracking-wide transition-all ${mode === "daily" ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"}`}
          >
            DAILY
          </button>
          <button
            onClick={() => setMode("weekly")}
            className={`text-sm font-black tracking-wide transition-all ${mode === "weekly" ? "text-foreground" : "text-muted-foreground hover:text-foreground/80"}`}
          >
            WEEKLY
          </button>
          
          <div 
            className={`absolute bottom-[-1px] h-0.5 bg-foreground transition-all duration-300 ${mode === 'daily' ? 'left-0 w-[42px]' : 'left-[66px] w-[58px]'}`} 
          />
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative z-10" id="routine-capture-area">
        {mode === "daily" && (
          <AnimatePresence mode="wait">
            <motion.div
              key="daily-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Massive Typographic Date Picker */}
              <div className="px-6 py-4 relative">
                <button 
                  onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                  className="flex items-end gap-3 group active:scale-95 transition-all"
                >
                  <span className="text-[56px] font-black tracking-tighter leading-none text-foreground group-hover:text-primary transition-colors">
                    {selectedDate.getDate()}
                  </span>
                  <div className="flex flex-col items-start pb-2">
                    <span className="text-xl font-bold leading-none text-muted-foreground">{selectedDate.toLocaleDateString("en-US", { month: "short" })}</span>
                    <span className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-1">
                      {selectedDayName} <ChevronDown className={`w-3 h-3 transition-transform ${isDatePickerOpen ? 'rotate-180' : ''}`} />
                    </span>
                  </div>
                </button>

                <AnimatePresence>
                  {isDatePickerOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={{ opacity: 0, y: -10, height: 0 }}
                      className="overflow-hidden mt-4 -mx-2"
                    >
                      <div className="grid grid-cols-6 gap-2 pb-4 pt-2 px-2">
                        {dateStrip.map((d, i) => {
                          const isSelected = d.toDateString() === selectedDate.toDateString();
                          return (
                            <button
                              key={i}
                              onClick={() => {
                                setSelectedDate(d);
                                setIsDatePickerOpen(false);
                              }}
                              className={`flex flex-col items-center justify-center aspect-square rounded-[14px] transition-all duration-300 border ${
                                isSelected 
                                  ? "bg-foreground text-background border-foreground scale-105 shadow-md" 
                                  : "bg-transparent text-muted-foreground border-border/40 hover:bg-secondary hover:border-border/60"
                              }`}
                            >
                              <span className="text-xl font-black mb-0.5">{d.getDate()}</span>
                              <span className="text-[9px] font-bold uppercase tracking-widest">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Glowing Timeline View */}
              <div className="px-6 pb-8 pt-4">
                {dailyWithBreaks.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-12 flex flex-col items-center justify-center text-center"
                  >
                    <RelaxMascot />
                    <h3 className="text-2xl font-black text-foreground mt-8 tracking-tighter">Day Off</h3>
                    <p className="text-sm text-muted-foreground mt-2 font-medium max-w-[200px]">Nothing scheduled. Enjoy the silence.</p>
                  </motion.div>
                ) : (
                  <div className="relative pl-4">
                    {/* The glowing vertical timeline axis */}
                    <div className="absolute left-[27px] top-4 bottom-4 w-1 bg-gradient-to-b from-primary/50 via-purple-500/50 to-primary/50 rounded-full blur-[2px]" />
                    <div className="absolute left-[28px] top-4 bottom-4 w-[2px] bg-border/50 rounded-full" />

                    <div className="flex flex-col gap-8">
                      {dailyWithBreaks.map((item, idx) => {
                        if (item.type === 'break') {
                          return (
                            <div key={`break-${idx}`} className="relative pl-12">
                              {/* Timeline Node */}
                              <div className="absolute left-[6px] top-1/2 -translate-y-1/2 w-4 h-4 bg-background border-2 border-border/80 rounded-full z-10 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full" />
                              </div>

                              <div className="flex items-center gap-4 py-2 opacity-60 grayscale">
                                <div className="bg-secondary p-3 rounded-[1.5rem]">
                                  <Coffee className="w-5 h-5 text-muted-foreground" />
                                </div>
                                <div>
                                  <span className="text-xs font-black text-muted-foreground tracking-widest uppercase">{item.duration} Break</span>
                                </div>
                              </div>
                            </div>
                          );
                        }

                        const entry = item.data as ClassEntry;
                        const cIndex = idx % GRADIENTS.length;
                        const gradient = GRADIENTS[cIndex];

                        return (
                          <motion.div 
                            key={entry.id} 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="relative pl-12 group"
                          >
                            {/* Glowing Timeline Node */}
                            <div className="absolute left-[6px] top-3 w-4 h-4 bg-background border-[3px] border-primary rounded-full z-10 flex items-center justify-center group-hover:scale-125 transition-transform">
                              <div className={`absolute inset-0 bg-gradient-to-r ${gradient} blur-[6px] opacity-60 rounded-full`} />
                            </div>

                            <div className="flex flex-col gap-1 pt-1.5">
                              {/* Time Range */}
                              <div className="text-[12px] font-black text-muted-foreground tracking-widest uppercase flex items-center gap-2">
                                {formatTime(entry.startTime)} <span className="text-border/50 font-normal">—</span> {formatTime(entry.endTime)}
                              </div>
                              
                              {/* Course Name (Massive Typography) */}
                              <h3 className="text-[22px] sm:text-[26px] font-black text-foreground leading-[1.1] tracking-tight mt-1 mb-3">
                                {entry.courseName || entry.courseCode}
                              </h3>
                              
                              {/* Meta Details Row */}
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center gap-1.5 bg-secondary px-3 py-1.5 rounded-full">
                                  <MapPin className="w-3.5 h-3.5 text-primary" />
                                  <span className="text-[11px] font-bold text-foreground">{entry.rawRoom || entry.room}</span>
                                </div>
                                
                                {((entry as any).facultyCode || entry.teacherInitials) && (
                                  <button 
                                    onClick={() => setSelectedTeacher({ initials: (entry as any).facultyCode || entry.teacherInitials, color: gradient, departmentId: entry.department || departmentId })}
                                    className="flex items-center gap-1.5 bg-secondary hover:bg-foreground hover:text-background transition-colors px-3 py-1.5 rounded-full active:scale-95 group/teacher"
                                  >
                                    <span className="text-[11px] font-black uppercase tracking-widest group-hover/teacher:text-background">
                                      {(entry as any).facultyCode || entry.teacherInitials}
                                    </span>
                                  </button>
                                )}

                                <div className="bg-secondary px-3 py-1.5 rounded-full">
                                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                                      {entry.batch}-{entry.section}{entry.labSection ? `(${entry.labSection})` : ''}
                                    </span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="px-6 pt-4 pb-8"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-[12px] font-black text-muted-foreground/80 tracking-widest uppercase">Weekly Overview</h2>
                </div>
              </div>

              <div className="rounded-[2rem] border border-border/40 bg-card overflow-hidden">
                 <div className="p-1">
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
