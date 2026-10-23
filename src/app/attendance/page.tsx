// @ts-nocheck
"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useAttendance } from "@/hooks/use-attendance";
import { useDepartments, useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { ChevronLeft, Check, X, BarChart2, Award, Clock, GraduationCap, CalendarDays, RefreshCw } from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AttendanceTrackerPage() {
  const router = useRouter();
  const { savedRoutine, savedCustomClasses, isLoaded: personalLoaded } = usePersonalization();
  const { departments, loading: deptsLoading } = useDepartments();
  const { 
    attendanceRecords, 
    isLoaded: attendanceLoaded, 
    markPresent, 
    markAbsent,
    resetCourse,
    getMarks
  } = useAttendance();
  useTrackVisit();

  const [activeTab, setActiveTab] = useState<"daily" | "stats">("daily");
  const [currentDay, setCurrentDay] = useState<string>("");

  useEffect(() => {
    setCurrentDay(new Date().toLocaleDateString("en-US", { weekday: "long" }));
  }, []);

  const deptId = savedRoutine?.department || "swe";
  const department = findDepartment(departments, deptId);
  const { versionId } = useLiveVersionId(department.id);
  const { classes: regularClasses, loading: classesLoading } = useClasses(
    versionId, 
    savedRoutine?.batch || "", 
    savedRoutine?.section || ""
  );

  const { mappings, loading: mappingsLoading } = useCourseMappings(deptId);

  const rawActiveClasses = savedCustomClasses && savedCustomClasses.length > 0 
    ? savedCustomClasses 
    : regularClasses;

  const activeClasses = useMemo(() => {
    return rawActiveClasses.map(c => ({
      ...c,
      courseName: mappings[c.courseCode || ""] || c.courseName || undefined
    }));
  }, [rawActiveClasses, mappings]);

  // Filter classes for TODAY, sorted by time
  const todaysClasses = useMemo(() => {
    if (!currentDay) return [];
    
    return activeClasses
      .filter(c => c.day === currentDay)
      .sort((a, b) => {
        const timeAStr = a.time || "";
        const timeBStr = b.time || "";
        
        const timeA = timeAStr.split("-")[0]?.trim() || "";
        const timeB = timeBStr.split("-")[0]?.trim() || "";
        
        const convertToMinutes = (t: string) => {
          if (!t) return Number.MAX_SAFE_INTEGER; // Put items without time at the end
          let [hours, minutes] = t.replace(/AM|PM/g, "").split(":").map(Number);
          if (t.includes("PM") && hours !== 12) hours += 12;
          if (t.includes("AM") && hours === 12) hours = 0;
          return (hours || 0) * 60 + (minutes || 0);
        };
        
        return convertToMinutes(timeA) - convertToMinutes(timeB);
      });
  }, [activeClasses, currentDay]);

  // Overall Stats calculation
  const overallStats = useMemo(() => {
    let totalClasses = 0;
    let totalPresents = 0;
    let totalMarks = 0;
    let activeCoursesCount = 0;
    
    // Find unique courses to calculate overall stats
    const uniqueCourses = new Map<string, string>();
    activeClasses.forEach(c => {
      if (c.courseCode) uniqueCourses.set(c.courseCode, c.courseName || c.courseCode);
    });

    Array.from(uniqueCourses.keys()).forEach(courseCode => {
      const record = attendanceRecords[courseCode];
      if (record && (record.present + record.absent) > 0) {
        const classes = record.present + record.absent;
        totalClasses += classes;
        totalPresents += record.present;
        const percentage = Math.round((record.present / classes) * 100);
        totalMarks += getMarks(percentage, classes);
        activeCoursesCount++;
      }
    });

    const averagePercentage = totalClasses > 0 ? Math.round((totalPresents / totalClasses) * 100) : 0;
    return { totalClasses, totalPresents, averagePercentage, totalMarks, activeCoursesCount };
  }, [activeClasses, attendanceRecords]);

  const isLoading = useMinLoadingTime(!personalLoaded || !attendanceLoaded || deptsLoading || !currentDay || mappingsLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Premium Header */}
      <div className="relative overflow-hidden bg-gradient-to-b from-primary/10 via-primary/5 to-background border-b border-border/40 pb-6 pt-8 px-4">
        <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
          <GraduationCap className="w-48 h-48 text-primary rotate-12 blur-sm" />
        </div>
        
        <div className="container mx-auto max-w-2xl relative z-10">
          <h1 className="text-4xl font-extrabold tracking-tight mb-2">
            Attendance <span className="text-primary">Tracker</span>
          </h1>
          <p className="text-muted-foreground text-sm max-w-md">
            Track your classes daily to secure your 7 marks.
          </p>
        </div>
      </div>

      <div className="flex-1 container mx-auto max-w-2xl px-4 py-8">
        
        {/* Toggle Tabs */}
        <div className="flex bg-secondary/50 p-1.5 rounded-2xl mb-8 border border-border/50">
          <button 
            onClick={() => setActiveTab("daily")}
            className={`flex-1 flex justify-center items-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all
              ${activeTab === "daily" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <CalendarDays className="h-4 w-4" /> Today
          </button>
          <button 
            onClick={() => setActiveTab("stats")}
            className={`flex-1 flex justify-center items-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all
              ${activeTab === "stats" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <BarChart2 className="h-4 w-4" /> Overview
          </button>
        </div>

        {activeTab === "daily" && (
          <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-black text-foreground">{currentDay}</h2>
              <span className="text-sm font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
                {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            </div>

            {classesLoading ? (
               <div className="flex justify-center py-12">
                 <div className="h-6 w-6 animate-spin rounded-full border-3 border-primary border-t-transparent" />
               </div>
            ) : todaysClasses.length === 0 ? (
              <div className="text-center py-16 bg-card border border-border/50 rounded-3xl relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-green-500/5 to-primary/5 pointer-events-none" />
                <Award className="h-16 w-16 text-primary/50 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">No Classes Today!</h3>
                <p className="text-muted-foreground text-sm max-w-[250px] mx-auto">
                  Take a break, relax, and enjoy your day off.
                </p>
              </div>
            ) : (
              <div className="space-y-5 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {todaysClasses.map((c, index) => {
                  const record = attendanceRecords[c.courseCode] || { present: 0, absent: 0 };
                  const total = record.present + record.absent;
                  const percentage = total > 0 ? Math.round((record.present / total) * 100) : 0;
                  
                  let progressColor = "bg-secondary";
                  if (total > 0) {
                    if (percentage >= 90) progressColor = "bg-green-500";
                    else if (percentage >= 75) progressColor = "bg-blue-500";
                    else if (percentage >= 60) progressColor = "bg-yellow-500";
                    else progressColor = "bg-red-500";
                  }

                  return (
                    <div key={`${c.courseCode}-${index}`} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-card text-muted-foreground group-[.is-active]:text-primary group-[.is-active]:bg-primary/10 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                        <Clock className="h-4 w-4" />
                      </div>
                      
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-card border border-border/50 rounded-3xl p-5 shadow-sm relative overflow-hidden">
                        {/* Overall Progress Indicator for this course */}
                        <div className="absolute top-0 left-0 w-full h-1 bg-secondary">
                           <div className={`h-full transition-all duration-1000 ${progressColor}`} style={{ width: `${total > 0 ? percentage : 0}%` }} />
                        </div>

                        <div className="flex justify-between items-start mb-3 mt-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-md tracking-wider">
                            {c.time}
                          </span>
                        </div>
                        
                        <h3 className="font-bold text-[15px] leading-tight mb-1 text-foreground">
                          {c.courseName}
                        </h3>
                        <p className="text-xs text-muted-foreground font-semibold mb-4">{c.courseCode}</p>

                        {record.lastMarkedDate === new Date().toISOString().split('T')[0] ? (
                          <div className="flex gap-2">
                            <div className="flex-1 bg-secondary/50 text-muted-foreground border border-border/50 py-2.5 rounded-xl flex items-center justify-center gap-2 font-bold text-xs">
                              <Check className="h-3.5 w-3.5" /> Marked Today
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button 
                              onClick={() => markPresent(c.courseCode, c.courseName || "")}
                              className="flex-1 bg-green-500/10 hover:bg-green-500/20 text-green-600 border border-green-500/20 py-2.5 rounded-xl flex items-center justify-center gap-2 font-bold text-xs transition-all active:scale-95"
                            >
                              <Check className="h-3.5 w-3.5" /> Present
                            </button>
                            <button 
                              onClick={() => markAbsent(c.courseCode, c.courseName || "")}
                              className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 py-2.5 rounded-xl flex items-center justify-center gap-2 font-bold text-xs transition-all active:scale-95"
                            >
                              <X className="h-3.5 w-3.5" /> Absent
                            </button>
                          </div>
                        )}
                        
                        <div className="mt-4 pt-3 border-t border-border/50 flex justify-between items-center">
                          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Overall</span>
                          <span className="text-xs font-bold">{total > 0 ? `${percentage}% (${record.present}/${total})` : "No records"}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "stats" && (
          <div className="space-y-6 pb-20">
            <div className="bg-primary text-primary-foreground rounded-3xl p-6 relative overflow-hidden shadow-lg shadow-primary/20">
              <div className="absolute -right-6 -top-6 p-8 bg-white/10 rounded-full blur-2xl" />
              <h3 className="font-bold text-primary-foreground/80 mb-1">Overall Attendance</h3>
              <div className="text-5xl font-extrabold mb-4">{overallStats.averagePercentage}%</div>
              
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-black/20 rounded-2xl p-4">
                  <div className="text-primary-foreground/70 text-xs font-semibold mb-1 uppercase tracking-wider">Total Classes</div>
                  <div className="text-2xl font-bold flex items-center gap-2">
                    <Clock className="h-5 w-5 opacity-70" /> {overallStats.totalClasses}
                  </div>
                </div>
                <div className="bg-black/20 rounded-2xl p-4">
                  <div className="text-primary-foreground/70 text-xs font-semibold mb-1 uppercase tracking-wider">Presents</div>
                  <div className="text-2xl font-bold flex items-center gap-2">
                    <Check className="h-5 w-5 opacity-70" /> {overallStats.totalPresents}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-3xl p-6 shadow-sm flex items-center gap-5">
              <div className="h-16 w-16 bg-yellow-500/10 rounded-2xl flex items-center justify-center shrink-0 border border-yellow-500/20">
                <Award className="h-8 w-8 text-yellow-500" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Expected Marks</h3>
                <div className="text-3xl font-extrabold text-foreground">
                  {overallStats.totalMarks} <span className="text-lg text-muted-foreground font-semibold">/ {overallStats.activeCoursesCount * 7}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Based on current percentage across {overallStats.activeCoursesCount} tracked courses.
                </p>
              </div>
            </div>

            {/* Reset Records Block */}
             <div className="bg-card border border-border/50 rounded-3xl p-5 shadow-sm">
              <h3 className="font-bold text-sm mb-3">Manage Records</h3>
              <div className="space-y-3">
                 {Array.from(new Set(activeClasses.map(c => c.courseCode))).filter(Boolean).map(courseCode => {
                   const course = activeClasses.find(c => c.courseCode === courseCode);
                   const record = attendanceRecords[courseCode as string];
                   if (!record || (record.present === 0 && record.absent === 0)) return null;

                   return (
                     <div key={courseCode} className="flex items-center justify-between bg-secondary/30 p-3 rounded-xl">
                       <div className="min-w-0 flex-1">
                         <p className="text-sm font-bold truncate pr-4">{course?.courseName || courseCode}</p>
                         <p className="text-xs text-muted-foreground">{courseCode}</p>
                       </div>
                       <button 
                          onClick={() => resetCourse(courseCode as string)}
                          className="h-8 w-8 flex items-center justify-center rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors shrink-0"
                          title="Reset Course Attendance"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                     </div>
                   )
                 })}
              </div>
            </div>

            <div className="bg-card border border-border/50 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-lg mb-2">Marks Grading System</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex justify-between border-b border-border/50 pb-2"><span>90% to 100%</span> <span className="font-bold text-foreground">7 Marks</span></li>
                <li className="flex justify-between border-b border-border/50 pb-2"><span>85% to 89%</span> <span className="font-bold text-foreground">6 Marks</span></li>
                <li className="flex justify-between border-b border-border/50 pb-2"><span>80% to 84%</span> <span className="font-bold text-foreground">5 Marks</span></li>
                <li className="flex justify-between border-b border-border/50 pb-2"><span>75% to 79%</span> <span className="font-bold text-foreground">4 Marks</span></li>
                <li className="flex justify-between border-b border-border/50 pb-2"><span>70% to 74%</span> <span className="font-bold text-foreground">3 Marks</span></li>
                <li className="flex justify-between border-b border-border/50 pb-2"><span>65% to 69%</span> <span className="font-bold text-foreground">2 Marks</span></li>
                <li className="flex justify-between pb-1"><span>60% to 64%</span> <span className="font-bold text-foreground">1 Mark</span></li>
              </ul>
            </div>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}
