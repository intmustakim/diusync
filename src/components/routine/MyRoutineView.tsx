"use client";

import { useMemo, useState } from "react";
import { formatTime, timeToMinutes, dayIndex } from "@/lib/normalize";
import type { ClassEntry, Teacher } from "@/lib/types";

import { MapPin, RefreshCw, Coffee, Download, Settings } from "lucide-react";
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

const GRADIENTS = [
  "from-pink-500 to-rose-500",
  "from-violet-500 to-purple-500",
  "from-blue-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
];

export function MyRoutineView({
  classes,
  departmentName,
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
  departmentName: string;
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
        department: `Department of ${departmentName}`,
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
    <div className="w-full max-w-5xl mx-auto min-h-screen pb-24 font-sans relative overflow-hidden bg-[#1a1b23]">
      <div className="relative z-10" id="routine-capture-area">
        {/* Header */}
        <header className="px-5 pt-8 pb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70 flex items-center gap-3">
                My Routine
                {semester && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-white uppercase tracking-wider border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)] backdrop-blur-md">
                    {semester}
                  </span>
                )}
              </h1>
              <p className="text-sm text-white/50 mt-1.5 font-medium">Dept. of {departmentName}</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={onRefresh}
                className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white transition-all shadow-lg"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Tabs & Settings */}
        <div className="px-5 flex items-center gap-3 mb-8">
          <div className="flex-1 bg-white/5 border border-white/10 p-1.5 rounded-[20px] backdrop-blur-xl flex max-w-sm">
            <button
              onClick={() => setMode("daily")}
              className={`flex-1 py-2.5 text-sm font-bold rounded-2xl transition-all duration-300 ${mode === "daily" ? "bg-white text-black shadow-lg" : "text-white/50 hover:text-white/80"}`}
            >
              Daily
            </button>
            <button
              onClick={() => setMode("weekly")}
              className={`flex-1 py-2.5 text-sm font-bold rounded-2xl transition-all duration-300 ${mode === "weekly" ? "bg-white text-black shadow-lg" : "text-white/50 hover:text-white/80"}`}
            >
              Weekly
            </button>
          </div>
          <button 
            onClick={onSettings}
            className="w-[52px] h-[52px] flex-shrink-0 bg-white/5 border border-white/10 backdrop-blur-xl rounded-[20px] flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white transition-all shadow-lg"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {mode === "daily" && (
          <AnimatePresence mode="wait">
            <motion.div
              key="daily-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {/* Date Strip */}
              <div className="px-5 mb-6">
                <div className="flex justify-start md:justify-center items-center gap-3 overflow-x-auto pt-2 pb-3 snap-x scrollbar-hide">
                  {dateStrip.map((d, i) => {
                    const isSelected = d.toDateString() === selectedDate.toDateString();
                    const dayNum = d.getDate();
                    const dayStr = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDate(d)}
                        className={`flex-shrink-0 snap-center flex flex-col items-center justify-center w-[56px] h-[80px] rounded-[22px] transition-all duration-300 ${
                          isSelected 
                            ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-[0_8px_20px_-6px_rgba(99,102,241,0.5)] border border-white/20 scale-105" 
                            : "bg-white/5 text-white/50 hover:bg-white/10 border border-transparent"
                        }`}
                      >
                        <span className={`text-[24px] font-black leading-none mb-1 ${isSelected ? "text-white" : "text-white/80"}`}>{dayNum}</span>
                        <span className={`text-[11px] font-bold tracking-wider ${isSelected ? "text-white/80" : "text-white/40"}`}>{dayStr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Schedule Header */}
              <div className="px-5 mb-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[13px] font-extrabold text-white/60 tracking-wider uppercase">Showing Schedule</h2>
                    {effectiveFrom && (
                      <p className="text-[11px] text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Effective: {effectiveFrom}
                      </p>
                    )}
                  </div>
                  <button 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/70 transition-all backdrop-blur-md disabled:opacity-50"
                  >
                    {isDownloading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Classes List */}
              <div className="px-5">
                {dailyWithBreaks.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-12 text-center"
                  >
                    <RelaxMascot />
                    <h3 className="text-xl font-black text-white mt-6 tracking-tight">It's your off day!</h3>
                    <p className="text-sm text-white/50 mt-2 font-medium">No classes scheduled for today. Take a breather.</p>
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dailyWithBreaks.map((item, idx) => {
                      if (item.type === 'break') {
                        return (
                          <div key={`break-${idx}`} className="flex h-[88px] relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.02] backdrop-blur-sm md:col-span-1">
                            <div className="w-[90px] flex flex-col items-center justify-center border-r border-white/10 relative">
                               <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent opacity-50" />
                               <span className="text-[11px] font-black text-white/40">{formatTime(item.start)}</span>
                               <div className="w-1 h-4 bg-white/10 my-1 rounded-full" />
                               <span className="text-[11px] font-black text-white/40">{formatTime(item.end)}</span>
                            </div>
                            <div className="flex-1 px-5 flex items-center justify-between">
                               <div className="flex items-center gap-3.5">
                                  <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shadow-inner">
                                     <Coffee className="w-5 h-5 text-white/60" />
                                  </div>
                                  <div>
                                     <p className="text-sm font-black text-white tracking-wide">Break Time</p>
                                     <p className="text-[11px] text-white/40 mt-0.5 font-medium">Time to recharge!</p>
                                  </div>
                               </div>
                               <div className="bg-white/10 border border-white/10 px-3 py-1.5 rounded-full text-[10px] font-bold text-white/70 shadow-sm">
                                 {item.duration}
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
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex h-[132px] relative overflow-hidden rounded-[32px] group bg-white/5 border border-white/10 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
                        >
                          {/* Left Time Column with Gradient */}
                          <div className={`w-[90px] flex-shrink-0 flex flex-col items-center justify-center bg-gradient-to-b ${gradient} text-white relative`}>
                            <div className="absolute inset-0 bg-black/10" />
                            <span className="text-[11px] font-black relative z-10 drop-shadow-md text-center px-1">{formatTime(entry.startTime)}</span>
                            <div className="w-1.5 h-6 bg-white/40 my-2 rounded-full relative z-10 shadow-inner" />
                            <span className="text-[11px] font-black relative z-10 drop-shadow-md text-center px-1">{formatTime(entry.endTime)}</span>
                          </div>
                          
                          {/* Right Detail Column */}
                          <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden">
                            <div className="flex justify-between items-start gap-2">
                              <h3 className="text-[15px] sm:text-base font-black text-white leading-tight pr-2 drop-shadow-sm line-clamp-2">
                                {entry.courseName || entry.courseCode}
                              </h3>
                              <div className="flex items-center gap-1.5 flex-shrink-0 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                                <MapPin className="w-3.5 h-3.5 text-white/50" />
                                <span className="text-[12px] font-bold text-white/80">{entry.rawRoom || entry.room}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-auto overflow-x-auto no-scrollbar">
                               {((entry as any).facultyCode || entry.teacherInitials) && (
                                 <button 
                                   onClick={() => setSelectedTeacher({ initials: (entry as any).facultyCode || entry.teacherInitials, color: gradient, departmentId: entry.department || departmentId })}
                                   className="flex-shrink-0 bg-white/10 hover:bg-white/20 transition-colors border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95"
                                 >
                                   <span className="text-[11px] font-black text-white/90 uppercase tracking-wider">
                                     {(entry as any).facultyCode || entry.teacherInitials}
                                   </span>
                                 </button>
                               )}
                               <div className="flex-shrink-0 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                                   <span className="text-[11px] font-bold text-white/50 uppercase tracking-wider whitespace-nowrap">
                                     {entry.batch}-{entry.section}{entry.labSection ? `(${entry.labSection})` : ''}
                                   </span>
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
              <div className="mb-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[13px] font-extrabold text-white/60 tracking-wider uppercase">Showing Schedule</h2>
                    {effectiveFrom && (
                      <p className="text-[11px] text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Effective: {effectiveFrom}
                      </p>
                    )}
                  </div>
                  <button 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/70 transition-all backdrop-blur-md disabled:opacity-50"
                  >
                    {isDownloading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl overflow-hidden shadow-2xl">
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
