"use client";

import { useMemo, useState } from "react";
import { formatTime, timeToMinutes, todayName, dayIndex } from "@/lib/normalize";
import type { ClassEntry } from "@/lib/types";
import { Settings, Download, MapPin, RefreshCw, Coffee } from "lucide-react";
import { RelaxMascot } from "./RelaxMascot";
import { RoutineGrid } from "@/components/RoutineGrid"; // We will customize a weekly grid later if needed, or reuse it
import { motion, AnimatePresence } from "framer-motion";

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

const COLORS = [
  { timeBg: "bg-indigo-600", cardBg: "bg-[#2A3756]", text: "text-indigo-100" },
  { timeBg: "bg-emerald-600", cardBg: "bg-[#1C5E50]", text: "text-emerald-100" },
  { timeBg: "bg-amber-600", cardBg: "bg-[#5D4222]", text: "text-amber-100" },
  { timeBg: "bg-rose-600", cardBg: "bg-[#5E2B35]", text: "text-rose-100" },
];

export function MyRoutineView({
  classes,
  departmentName,
  semester,
  effectiveFrom,
  onRefresh,
  onSettings,
}: {
  classes: ClassEntry[];
  departmentName: string;
  semester: string;
  effectiveFrom?: string;
  onRefresh?: () => void;
  onSettings?: () => void;
}) {
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  
  // Initialize date logic
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(today);

  // Generate a week of dates around current date (or starting from today)
  const dateStrip = useMemo(() => {
    const dates = [];
    const current = new Date(today);
    // Start from 2 days ago just to show a scrollable strip
    current.setDate(current.getDate() - 2);
    
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [today.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedDayName = selectedDate.toLocaleDateString("en-US", { weekday: "short" });
  
  const dailyClasses = useMemo(() => {
    return classes
      .filter((entry) => String(entry.day) === selectedDayName)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [classes, selectedDayName]);

  // Insert breaks if gap > 60mins (Optional, based on screenshot we have a break time card)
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
    <div className="w-full max-w-lg mx-auto bg-[#1a1b23] min-h-screen text-slate-200 pb-12 font-sans">
      {/* Header */}
      <header className="px-5 pt-6 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Class Routine
              {semester && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white uppercase tracking-wider">
                  {semester}
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-400 mt-1">Dept. of {departmentName}</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={onRefresh}
              className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-blue-500 hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 rounded-full bg-slate-600 overflow-hidden shadow-sm">
              <img src="https://api.dicebear.com/9.x/avataaars/svg?seed=Felix" alt="Profile" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </header>

      {/* Tabs & Settings */}
      <div className="px-5 flex items-center gap-3 mb-6">
        <div className="flex-1 bg-[#23242c] p-1 rounded-2xl flex">
          <button
            onClick={() => setMode("daily")}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${mode === "daily" ? "bg-blue-600 text-white shadow-md" : "text-slate-400"}`}
          >
            Daily
          </button>
          <button
            onClick={() => setMode("weekly")}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${mode === "weekly" ? "bg-blue-600 text-white shadow-md" : "text-slate-400"}`}
          >
            Weekly
          </button>
        </div>
        <button 
          onClick={onSettings}
          className="w-12 h-12 flex-shrink-0 bg-[#23242c] rounded-2xl flex items-center justify-center text-slate-400 hover:text-white transition-colors"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {mode === "daily" && (
        <AnimatePresence mode="wait">
          <motion.div
            key="daily-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* Date Strip */}
            <div className="px-5 mb-4">
              <div className="flex justify-between items-center bg-[#23242c] p-2 rounded-2xl">
                {dateStrip.map((d, i) => {
                  const isSelected = d.toDateString() === selectedDate.toDateString();
                  const dayNum = d.getDate();
                  const dayStr = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedDate(d)}
                      className={`flex flex-col items-center justify-center w-12 h-[72px] rounded-xl transition-colors ${
                        isSelected ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:bg-slate-800"
                      }`}
                    >
                      <span className={`text-xl font-bold ${isSelected ? "text-white" : "text-slate-200"}`}>{dayNum}</span>
                      <span className={`text-[10px] font-semibold mt-1 tracking-wider ${isSelected ? "text-blue-100" : "text-slate-500"}`}>{dayStr}</span>
                      {isSelected && <div className="w-4 h-1 bg-white/40 rounded-full mt-2" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Schedule Header */}
            <div className="px-5 mb-5">
              <div className="bg-[#23242c] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-200">Showing: My Schedule</h2>
                  {effectiveFrom && (
                    <p className="text-xs text-emerald-400 mt-1 font-medium">Effective From: {effectiveFrom}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button className="w-10 h-10 rounded-full bg-slate-700/50 flex items-center justify-center text-slate-300">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Classes List */}
            <div className="px-5 space-y-4">
              {dailyWithBreaks.length === 0 ? (
                <div className="mt-12 text-center">
                  <RelaxMascot />
                  <h3 className="text-lg font-bold text-white mt-4">Today's your off day</h3>
                  <p className="text-sm text-slate-400 mt-2">No classes on today. Chill and enjoy!</p>
                </div>
              ) : (
                dailyWithBreaks.map((item, idx) => {
                  if (item.type === 'break') {
                    return (
                      <div key={`break-${idx}`} className="flex h-24 relative overflow-hidden rounded-3xl border-2 border-dashed border-slate-700 bg-transparent">
                        <div className="w-[100px] flex flex-col items-center justify-center border-r border-dashed border-slate-700">
                           <span className="text-xs font-bold text-slate-300">{formatTime(item.start)}</span>
                           <div className="w-0.5 h-6 bg-slate-700 my-1 rounded-full" />
                           <span className="text-xs font-bold text-slate-300">{formatTime(item.end)}</span>
                        </div>
                        <div className="flex-1 px-4 flex items-center justify-between">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center">
                                 <Coffee className="w-5 h-5 text-slate-400" />
                              </div>
                              <div>
                                 <p className="text-sm font-bold text-slate-200 uppercase tracking-wide">Break Time</p>
                                 <p className="text-xs text-slate-400 mt-0.5">Time to recharge and get ready!</p>
                              </div>
                           </div>
                           <div className="bg-slate-800/80 px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-300">
                             {item.duration}
                           </div>
                        </div>
                      </div>
                    );
                  }

                  const entry = item.data as ClassEntry;
                  const cIndex = idx % COLORS.length;
                  const color = COLORS[cIndex];

                  return (
                    <div key={entry.id} className="flex h-32 relative overflow-hidden rounded-3xl group">
                      {/* Left Time Column */}
                      <div className={`w-[100px] flex flex-col items-center justify-center ${color.timeBg} text-white`}>
                        <span className="text-[11px] font-bold">{formatTime(entry.startTime)}</span>
                        <div className="w-1 h-8 bg-white/30 my-2 rounded-full" />
                        <span className="text-[11px] font-bold">{formatTime(entry.endTime)}</span>
                      </div>
                      
                      {/* Right Detail Column */}
                      <div className={`flex-1 p-4 ${color.cardBg} flex flex-col justify-between relative`}>
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-sm font-bold text-white leading-tight pr-6">
                            {entry.courseName || entry.courseCode}
                          </h3>
                          <div className="flex flex-col items-end flex-shrink-0">
                            <MapPin className="w-5 h-5 text-blue-200 mb-1" />
                            <span className="text-sm font-black text-white">{entry.rawRoom || entry.room}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 mt-auto">
                           {(entry as any).facultyCode || entry.teacherInitials ? (
                             <div className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5">
                               <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                                 {(entry as any).facultyCode || entry.teacherInitials}
                               </span>
                             </div>
                           ) : null}
                           <div className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5">
                               <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                                 {entry.batch}-{entry.section}{entry.labSection ? `(${entry.labSection})` : ''}
                               </span>
                           </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {mode === "weekly" && (
        <AnimatePresence mode="wait">
          <motion.div
            key="weekly-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="px-5"
          >
            {/* Download Action Bar */}
             <div className="mb-5">
              <div className="bg-[#23242c] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-200">Showing: My Schedule</h2>
                  {effectiveFrom && (
                    <p className="text-xs text-emerald-400 mt-1 font-medium">Effective From: {effectiveFrom}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button className="w-10 h-10 rounded-full bg-slate-700/50 flex items-center justify-center text-slate-300">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Custom Grid mimicking the screenshot */}
            {/* For now, utilizing a styled version of RoutineGrid or custom CSS Grid */}
            <div className="rounded-3xl border border-slate-700/50 bg-[#23242c] overflow-hidden overflow-x-auto shadow-xl">
               {/* Due to complexity of exactly mapping the screenshot's staggered card look, 
                   we will render a compact version of our existing RoutineGrid but with updated colors to match this dark theme. */}
               <div className="p-2 sm:p-4">
                  <RoutineGrid classes={classes} showSection={false} />
               </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
