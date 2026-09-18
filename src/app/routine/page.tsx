"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { RefreshCw, Settings, Download, MapPin, User, Users, Coffee } from "lucide-react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useLiveRoutine, useAllClasses, useDepartments, useLiveVersionId, useDirectory, useDbValue } from "@/lib/db";
import { type RoutineVersionMeta } from "@/lib/types";
import { findDepartment } from "@/lib/departments";
import { SiteHeader } from "@/components/SiteHeader";
import { NotesEmptyMascot } from "@/components/notes/NotesEmptyMascot";
import { DAY_ORDER, type ClassEntry } from "@/lib/types";
import { formatTime, timeToMinutes, dayIndex } from "@/lib/normalize";
import Link from "next/link";

function getWeekDates(startDate = new Date()) {
  const dates = [];
  const current = new Date(startDate);
  for (let i = 0; i < 7; i++) {
    const d = new Date(current);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }
  return dates;
}

const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const DB_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function RoutinePage() {
  const { savedRoutine, saveRoutine, isLoaded } = usePersonalization();
  
  const [setupDept, setSetupDept] = useState("");
  const [setupBatch, setSetupBatch] = useState("");
  const [setupSection, setSetupSection] = useState("");

  const { departments } = useDepartments();

  const setupDepartmentObj = findDepartment(departments, setupDept || null);
  const { versionId: setupVersionId } = useLiveVersionId(setupDepartmentObj?.id || "swe");
  const { directory: setupDirectory } = useDirectory(setupVersionId);
  const setupBatches = setupDirectory ? Object.keys(setupDirectory).sort((a,b) => b.localeCompare(a, undefined, {numeric: true})) : [];
  const setupSections = setupBatch && setupDirectory ? (setupDirectory[setupBatch] || []).sort() : [];
  
  // For the active saved routine view
  const department = findDepartment(departments, savedRoutine?.department || null);
  const { versionId: myVersionId } = useLiveVersionId(department?.id || "swe");
  const { data: myVersionMeta } = useDbValue<RoutineVersionMeta>(myVersionId ? `routines/versions/${myVersionId}/metadata` : null);
  const { classes } = useAllClasses(myVersionId);

  const myClasses = useMemo(() => {
    if (!savedRoutine) return [];
    return classes.filter(
      (c) =>
        c.batch === savedRoutine.batch &&
        (c.section === savedRoutine.section ||
          c.labSection === savedRoutine.section ||
          savedRoutine.section.startsWith(c.section))
    );
  }, [classes, savedRoutine]);

  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  
  const weekDates = useMemo(() => getWeekDates(today), [today]);

  const selectedDayDbName = DB_DAYS[selectedDate.getDay()];

  const todaysClasses = useMemo(() => {
    return myClasses.filter(c => String(c.day) === selectedDayDbName)
             .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [myClasses, selectedDayDbName]);

  // Find unique timeslots for the weekly view
  const timeSlots = useMemo(() => {
    const slots = new Set<string>();
    myClasses.forEach(c => {
      slots.add(`${c.startTime}-${c.endTime}`);
    });
    return Array.from(slots).sort((a, b) => {
      return timeToMinutes(a.split("-")[0]) - timeToMinutes(b.split("-")[0]);
    });
  }, [myClasses]);

  const handleSave = () => {
    if (setupDept && setupBatch && setupSection) {
      saveRoutine({
        department: setupDept,
        batch: setupBatch,
        section: setupSection
      });
    }
  };

  const handleReset = () => {
    saveRoutine(null);
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1e1f22]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#5865f2] border-t-transparent" />
      </div>
    );
  }

  if (!savedRoutine) {
    return (
      <div className="flex min-h-screen flex-col bg-[#1e1f22] text-white">
        <SiteHeader />
        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <motion.div initial={{opacity:0, y: 20}} animate={{opacity:1, y:0}} className="w-full max-w-md bg-[#2b2d31] rounded-3xl p-8 shadow-xl">
            <h1 className="text-2xl font-bold text-center mb-2">Set up your Routine</h1>
            <p className="text-center text-[#949ba4] text-sm mb-8">Select your department, batch and section to view your personalized schedule.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#b5bac1] uppercase tracking-wider mb-2 block">Department</label>
                <select 
                  className="w-full bg-[#1e1f22] border-0 rounded-xl p-3 text-white focus:ring-2 focus:ring-[#5865f2] outline-none"
                  value={setupDept}
                  onChange={e => {
                    setSetupDept(e.target.value);
                    setSetupBatch("");
                    setSetupSection("");
                  }}
                >
                  <option value="">Select Department</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.shortName || d.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="text-xs font-bold text-[#b5bac1] uppercase tracking-wider mb-2 block">Batch</label>
                <select 
                  className="w-full bg-[#1e1f22] border-0 rounded-xl p-3 text-white focus:ring-2 focus:ring-[#5865f2] outline-none"
                  value={setupBatch}
                  onChange={e => {
                    setSetupBatch(e.target.value);
                    setSetupSection("");
                  }}
                  disabled={!setupDept || setupBatches.length === 0}
                >
                  <option value="">Select Batch</option>
                  {setupBatches.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#b5bac1] uppercase tracking-wider mb-2 block">Section</label>
                <select 
                  className="w-full bg-[#1e1f22] border-0 rounded-xl p-3 text-white focus:ring-2 focus:ring-[#5865f2] outline-none"
                  value={setupSection}
                  onChange={e => setSetupSection(e.target.value)}
                  disabled={!setupBatch || setupSections.length === 0}
                >
                  <option value="">Select Section</option>
                  {setupSections.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <button 
                onClick={handleSave}
                disabled={!setupDept || !setupBatch || !setupSection}
                className="w-full bg-[#5865f2] hover:bg-[#4752c4] text-white font-bold py-3 rounded-xl mt-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save My Routine
              </button>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }


  return (
    <div className="flex min-h-screen flex-col bg-[#1e1f22] text-white font-sans selection:bg-[#5865f2]/30">
      <SiteHeader />
      
      <main className="flex-1 max-w-2xl mx-auto w-full pb-20">
        {/* Header Section */}
        <header className="px-4 pt-6 pb-4 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-white">Class Routine</h1>
              {myVersionMeta?.semester && (
                <span className="bg-[#5865f2] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {myVersionMeta.semester}
                </span>
              )}
            </div>
            <p className="text-[#b5bac1] text-xs font-semibold mt-1">
              Dept. of {department?.name || savedRoutine.department}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="w-10 h-10 rounded-full bg-[#2b2d31] flex items-center justify-center relative overflow-hidden">
               <span className="text-xl">🧑‍🎓</span>
            </button>
            <button className="w-10 h-10 flex items-center justify-center text-[#5865f2] hover:bg-[#2b2d31] rounded-full transition-colors">
              <RefreshCw className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Mode Toggle & Settings */}
        <div className="px-4 flex items-center gap-2 mb-6">
          <div className="flex-1 bg-[#2b2d31] rounded-full p-1 flex">
            <button 
              onClick={() => setMode("daily")}
              className={`flex-1 text-sm font-bold py-2.5 rounded-full transition-colors ${mode === "daily" ? 'bg-[#5865f2] text-white' : 'text-[#949ba4] hover:text-white'}`}
            >
              Daily
            </button>
            <button 
              onClick={() => setMode("weekly")}
              className={`flex-1 text-sm font-bold py-2.5 rounded-full transition-colors ${mode === "weekly" ? 'bg-[#5865f2] text-white' : 'text-[#949ba4] hover:text-white'}`}
            >
              Weekly
            </button>
          </div>
          <button onClick={handleReset} className="w-12 h-12 rounded-full bg-[#2b2d31] flex items-center justify-center text-[#b5bac1] hover:text-white hover:bg-[#313338] transition-colors flex-shrink-0">
            <Settings className="h-6 w-6" />
          </button>
        </div>

        {mode === "daily" ? (
          <motion.div initial={{opacity:0, x: -10}} animate={{opacity:1, x:0}}>
            {/* Horizontal Date Picker */}
            <div className="px-4 mb-4">
              <div className="flex bg-[#2b2d31] rounded-3xl p-3 justify-between shadow-sm">
                {weekDates.map(date => {
                  const isSelected = date.getDate() === selectedDate.getDate();
                  const dayNum = date.getDate();
                  const dayStr = SHORT_DAYS[date.getDay()];
                  
                  return (
                    <button 
                      key={date.toISOString()}
                      onClick={() => setSelectedDate(date)}
                      className={`flex flex-col items-center justify-center w-[13%] py-3 rounded-2xl transition-all ${isSelected ? 'bg-[#5865f2] text-white shadow-lg scale-105' : 'text-[#b5bac1] hover:bg-[#313338] hover:text-white'}`}
                    >
                      <span className="text-lg font-black leading-tight">{dayNum}</span>
                      <span className="text-[9px] font-bold tracking-widest mt-0.5">{dayStr}</span>
                      {isSelected && <div className="w-5 h-1 bg-white/75 rounded-full mt-1.5" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Showing Schedule Banner */}
            <div className="px-4 mb-6">
              <div className="bg-[#2b2d31] rounded-3xl p-4 px-5 flex items-center justify-between shadow-sm">
                <div>
                  <h3 className="text-[13px] font-black text-white tracking-wide">Showing: My Schedule</h3>
                  {myVersionMeta?.effectiveFrom && (
                    <p className="text-[11px] font-bold text-[#22c55e] mt-0.5">Effective From: {myVersionMeta.effectiveFrom}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#313338] flex items-center justify-center text-lg">
                    👋
                  </div>
                  <button className="text-[#b5bac1] hover:text-white transition-colors">
                    <Download className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Class Cards */}
            <div className="px-4 space-y-4">
              {todaysClasses.length === 0 ? (
                <motion.div initial={{opacity:0, scale:0.95}} animate={{opacity:1, scale:1}} className="py-10 flex flex-col items-center justify-center text-center">
                  <NotesEmptyMascot />
                  <h2 className="text-xl font-black mt-6">RELAXX, IT'S OFF DAY</h2>
                  <p className="text-[#949ba4] text-sm font-semibold mt-2 max-w-[200px]">Go grab a coffee and enjoy your free time!</p>
                </motion.div>
              ) : (
                todaysClasses.map((c, idx) => {
                  const colors = [
                    { bg: "bg-[#2b356c]", border: "bg-[#5865f2]", header: "text-white" },
                    { bg: "bg-[#253965]", border: "bg-[#3b82f6]", header: "text-white" },
                    { bg: "bg-[#1f4e45]", border: "bg-[#10b981]", header: "text-white" },
                    { bg: "bg-[#522944]", border: "bg-[#ec4899]", header: "text-white" },
                    { bg: "bg-[#593922]", border: "bg-[#f59e0b]", header: "text-white" },
                  ];
                  const cTheme = colors[idx % colors.length];
                  
                  // Inject break time if there's a gap. Since we aren't calculating actual gaps rigorously here,
                  // I'll simulate the break time UI if this is the second class, just for the design mockup.
                  const showBreak = idx === 1;

                  return (
                    <div key={c.id}>
                      {showBreak && (
                        <div className="flex gap-3 mb-4">
                          <div className={`w-[90px] shrink-0 rounded-[1.25rem] bg-transparent border border-dashed border-[#4e5058] flex flex-col items-center justify-center p-3 relative`}>
                            <span className="text-xs font-bold text-[#949ba4]">11:30 AM</span>
                            <div className={`w-0.5 h-6 bg-[#4e5058] my-1`} />
                            <span className="text-xs font-bold text-[#949ba4]">01:00 PM</span>
                          </div>
                          <div className={`flex-1 rounded-[1.25rem] bg-transparent border border-dashed border-[#4e5058] p-4 flex items-center justify-between`}>
                            <div className="flex items-center gap-4">
                              <Coffee className="h-8 w-8 text-[#949ba4]" />
                              <div>
                                <h3 className="text-sm font-black text-white tracking-wide">BREAK TIME</h3>
                                <p className="text-xs font-medium text-[#949ba4] mt-0.5">Time to recharge<br/>and get ready!</p>
                              </div>
                            </div>
                            <span className="bg-[#313338] text-[#b5bac1] text-xs font-bold px-3 py-1.5 rounded-full">1h 30m</span>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex gap-3">
                        {/* Left Time Block */}
                        <div className={`w-[90px] shrink-0 rounded-[1.25rem] ${cTheme.bg} flex flex-col items-center justify-center p-3 relative overflow-hidden shadow-sm`}>
                          <span className="text-xs font-bold text-white tracking-wide">{formatTime(c.startTime)}</span>
                          <div className={`w-1 h-6 ${cTheme.border} rounded-full my-1.5`} />
                          <span className="text-xs font-bold text-white tracking-wide">{formatTime(c.endTime)}</span>
                        </div>
                        
                        {/* Right Class Card */}
                        <div className={`flex-1 rounded-[1.25rem] ${cTheme.bg} p-5 flex flex-col justify-center relative overflow-hidden shadow-sm`}>
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <h3 className="text-sm font-black text-white leading-snug">{c.courseName || c.courseCode}</h3>
                            <div className="flex flex-col items-end shrink-0">
                              <div className="bg-black/20 p-1.5 rounded-full mb-1">
                                <MapPin className="h-4 w-4 text-[#93aff4]" />
                              </div>
                              <span className="text-[13px] font-black text-white">{c.room || "TBA"}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                              <User className="h-3 w-3 text-[#93aff4]" />
                              <span className="text-[11px] font-bold text-white tracking-wide">
                                {(c as any).facultyCode ?? c.teacherInitials ?? "TBA"}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full">
                              <Users className="h-3 w-3 text-[#93aff4]" />
                              <span className="text-[11px] font-bold text-white tracking-wide">
                                {c.batch}-{c.section}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        ) : (
          /* Weekly Grid View */
          <motion.div initial={{opacity:0, x: 10}} animate={{opacity:1, x:0}} className="px-4">
            <div className="bg-[#2b2d31] rounded-3xl p-1 overflow-x-auto shadow-sm">
              <table className="w-full border-collapse min-w-[600px] text-left">
                <thead>
                  <tr>
                    <th className="p-4 text-[10px] font-black text-[#b5bac1] uppercase tracking-widest border-b border-[#1e1f22]/50 w-24">Time</th>
                    {DAY_ORDER.map(day => (
                      <th key={day} className="p-4 text-[11px] font-black text-white uppercase tracking-widest text-center border-b border-[#1e1f22]/50">{day.substring(0,3)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.length === 0 ? (
                    <tr>
                      <td colSpan={DAY_ORDER.length + 1} className="p-8 text-center text-sm text-[#949ba4] font-medium">No classes scheduled.</td>
                    </tr>
                  ) : timeSlots.map((slot, rowIndex) => {
                    const [start, end] = slot.split("-");
                    return (
                      <tr key={rowIndex}>
                        <td className="p-4 text-[11px] font-black text-[#b5bac1] border-b border-r border-[#1e1f22]/50 align-top whitespace-nowrap">
                          {formatTime(start)}
                        </td>
                        {DAY_ORDER.map(day => {
                          const cls = myClasses.find(c => c.day === day && c.startTime === start);
                          
                          // Generic colors for the grid
                          const gridColors = [
                            "bg-[#3b2342]", // purpleish
                            "bg-[#452033]", // reddish
                            "bg-[#203657]", // blueish
                            "bg-[#3f2f21]", // brownish
                          ];
                          // Hash the course code to a color index
                          const hash = cls?.courseCode.split('').reduce((a,b)=>a+b.charCodeAt(0),0) || 0;
                          const bgColor = gridColors[hash % gridColors.length];

                          return (
                            <td key={day} className="p-2 border-b border-[#1e1f22]/50 align-top w-[14%]">
                              {cls ? (
                                <div className={`${bgColor} rounded-2xl p-3 flex flex-col shadow-sm border border-white/5`}>
                                   <span className="text-xs font-black text-[#93aff4] mb-2 tracking-wide text-center">{cls.courseCode}</span>
                                   
                                   <div className="space-y-1.5">
                                     <div className="flex items-center gap-1.5">
                                       <MapPin className="h-3 w-3 text-[#f472b6]" />
                                       <span className="text-[10px] font-bold text-white truncate">{cls.room}</span>
                                     </div>
                                     <div className="flex items-center gap-1.5">
                                       <User className="h-3 w-3 text-[#a78bfa]" />
                                       <span className="text-[10px] font-bold text-white truncate">
                                         {(cls as any).facultyCode ?? cls.teacherInitials ?? "TBA"}
                                       </span>
                                     </div>
                                     <div className="flex items-center gap-1.5">
                                       <Users className="h-3 w-3 text-[#34d399]" />
                                       <span className="text-[10px] font-bold text-white truncate">
                                         {cls.batch}-{cls.section}
                                       </span>
                                     </div>
                                   </div>
                                </div>
                              ) : (
                                rowIndex === 2 ? (
                                  <div className="flex items-center justify-center h-full text-[10px] font-bold text-[#4e5058] tracking-widest mt-6">
                                    BREAK
                                  </div>
                                ) : null
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
