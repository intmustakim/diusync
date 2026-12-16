"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePersonalization } from "@/hooks/use-personalization";
import { useAttendance } from "@/hooks/use-attendance";
import { useDepartments, useLiveVersionId, useClasses, useCourseMappings } from "@/lib/db";
import { findDepartment } from "@/lib/departments";
import { useBbaClassRoutine } from "@/hooks/use-bba-routine";
import { isDiuhubDeptId, useDiuhubRoutine } from "@/hooks/use-diuhub-routine";
import { ChevronLeft, Check, X, BarChart2, Award, Clock, GraduationCap, CalendarDays, RefreshCw } from "lucide-react";
import { useTrackVisit } from "@/lib/analytics";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHeader } from "@/components/shared/PageHeader";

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
  const isBba = deptId.toLowerCase() === "bba";
  const isDiuhub = isDiuhubDeptId(deptId);
  const department = findDepartment(departments, deptId);
  const { versionId } = useLiveVersionId(isBba || isDiuhub ? "" : department.id);
  const { classes: fbRegularClasses, loading: fbClassesLoading } = useClasses(
    isBba || isDiuhub ? null : versionId,
    savedRoutine?.batch || "",
    savedRoutine?.section || ""
  );
  const { classes: bbaRegularClasses, loading: bbaClassesLoading } = useBbaClassRoutine(
    savedRoutine?.batch || "",
    savedRoutine?.section || "",
    { enabled: isBba }
  );
  const { classes: diuhubRegularClasses, loading: diuhubClassesLoading } = useDiuhubRoutine(
    deptId,
    savedRoutine?.batch || "",
    savedRoutine?.section || "",
    { enabled: isDiuhub }
  );
  const regularClasses = isBba
    ? bbaRegularClasses
    : isDiuhub
      ? diuhubRegularClasses
      : fbRegularClasses;
  const classesLoading = isBba
    ? bbaClassesLoading
    : isDiuhub
      ? diuhubClassesLoading
      : fbClassesLoading;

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
    
    const getTimeString = (t: any): string => {
      if (!t) return "";
      if (typeof t === "string") return t;
      if (typeof t === "object") return t.original || t.start || "";
      return "";
    };

    const convertToMinutes = (t: string) => {
      if (!t) return Number.MAX_SAFE_INTEGER; // Put items without time at the end
      let [hours, minutes] = t.replace(/AM|PM/g, "").split(":").map(Number);
      if (t.includes("PM") && hours !== 12) hours += 12;
      if (t.includes("AM") && hours === 12) hours = 0;
      return (hours || 0) * 60 + (minutes || 0);
    };

    return activeClasses
      .filter(c => c.day === currentDay)
      .sort((a, b) => {
        const timeAStr = getTimeString(a.time);
        const timeBStr = getTimeString(b.time);
        
        const timeA = timeAStr.split("-")[0]?.trim() || "";
        const timeB = timeBStr.split("-")[0]?.trim() || "";
        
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
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full">
        <div className="w">
          <PageHeader
            eyebrow="Academic tracker"
            eyebrowIcon={CalendarDays}
            title="Attendance Tracker"
            description="Track your daily class presence and monitor continuous assessment marks (up to 7 marks)."
          />

          {/* Segmented Toggle Tabs */}
          <div className="mt-6 inline-flex p-1 bg-[var(--fld)] border border-[var(--fbd)] rounded-[10px] gap-1">
            <button 
              onClick={() => setActiveTab("daily")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-[7px] font-semibold text-xs transition-colors cursor-pointer
                ${activeTab === "daily" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Today's Schedule
            </button>
            <button 
              onClick={() => setActiveTab("stats")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-[7px] font-semibold text-xs transition-colors cursor-pointer
                ${activeTab === "stats" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}
            >
              <BarChart2 className="h-3.5 w-3.5" /> Course Overview
            </button>
          </div>

          <div className="mt-6 pb-12">
            {activeTab === "daily" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--fg)] font-display">{currentDay}</h2>
                  <span className="text-xs font-semibold text-[var(--fg)] bg-[var(--sub)] border border-[var(--border)] px-3 py-1 rounded-full">
                    {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>

                {classesLoading ? (
                  <div className="flex justify-center py-16">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--fg)] border-t-transparent" />
                  </div>
                ) : todaysClasses.length === 0 ? (
                  <div className="text-center py-16 bg-[var(--card)] border border-[var(--border)] rounded-[18px]">
                    <Award className="h-10 w-10 text-[var(--muted)]/40 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-[var(--fg)] mb-1 font-display">No Classes Today!</h3>
                    <p className="text-[var(--muted)] text-xs max-w-[250px] mx-auto">
                      Take a break, relax, or catch up on coursework.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {todaysClasses.map((c, index) => {
                      const courseCode = c.courseCode || "";
                      const record = (courseCode ? attendanceRecords[courseCode] : null) || { present: 0, absent: 0, lastMarkedDate: undefined };
                      const total = record.present + record.absent;
                      const percentage = total > 0 ? Math.round((record.present / total) * 100) : 0;
                      const timeDisplay = typeof c.time === "object" && c.time ? (c.time.original || c.time.start || "") : String(c.time || "");

                      return (
                        <div key={`${courseCode}-${index}`} className="w-full bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-5 transition-all hover:border-[var(--fg)]/30 relative overflow-hidden flex flex-col justify-between shadow-xs">
                          {/* Overall Progress Indicator */}
                          <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sub)]">
                             <div className="h-full bg-[var(--fg)] transition-all duration-500" style={{ width: `${total > 0 ? percentage : 0}%` }} />
                          </div>

                          <div>
                            <div className="flex justify-between items-start mb-2.5 mt-1">
                              <span className="text-xs font-mono font-semibold px-2.5 py-0.5 bg-[var(--sub)] border border-[var(--border)] text-[var(--fg)] rounded-[6px] tabular-nums">
                                {timeDisplay}
                              </span>
                            </div>
                            
                            <h3 className="font-bold text-sm sm:text-base leading-snug mb-1 text-[var(--fg)] font-display">
                              {c.courseName}
                            </h3>
                            <p className="text-xs text-[var(--muted)] font-mono font-medium mb-4">{courseCode}</p>
                          </div>

                          <div>
                            {record.lastMarkedDate === new Date().toISOString().split('T')[0] ? (
                              <div className="bg-[var(--sub)] text-[var(--fg)] border border-[var(--border)] py-2 rounded-[8px] flex items-center justify-center gap-1.5 font-semibold text-xs">
                                <Check className="h-3.5 w-3.5 text-emerald-500" /> Marked Today
                              </div>
                            ) : (
                              <div className="flex gap-2.5">
                                <button 
                                  onClick={() => courseCode && markPresent(courseCode, c.courseName || "")}
                                  className="flex-1 bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 py-2 rounded-[8px] flex items-center justify-center gap-1.5 font-bold text-xs transition-opacity cursor-pointer shadow-xs"
                                >
                                  <Check className="h-3.5 w-3.5" /> Present
                                </button>
                                <button 
                                  onClick={() => courseCode && markAbsent(courseCode, c.courseName || "")}
                                  className="flex-1 bg-[var(--sub)] border border-[var(--border)] text-[var(--fg)] hover:bg-[var(--card-hover)] py-2 rounded-[8px] flex items-center justify-center gap-1.5 font-semibold text-xs transition-colors cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" /> Absent
                                </button>
                              </div>
                            )}
                            
                            <div className="mt-4 pt-3 border-t border-[var(--border)] flex justify-between items-center text-xs">
                              <span className="text-[11px] font-medium text-[var(--muted)]">Overall Presence</span>
                              <span className="font-mono font-bold text-[var(--fg)] tabular-nums">{total > 0 ? `${percentage}% (${record.present}/${total})` : "No records yet"}</span>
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
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 shadow-xs">
                    <span className="text-xs font-semibold text-[var(--muted)]">Overall Attendance Percentage</span>
                    <div className="text-4xl sm:text-5xl font-extrabold text-[var(--fg)] my-2 font-display tabular-nums">
                      {overallStats.averagePercentage}%
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="bg-[var(--sub)] border border-[var(--border)] rounded-[12px] p-3.5">
                        <div className="text-[var(--muted)] text-xs font-medium mb-1">Total Classes</div>
                        <div className="text-lg font-bold text-[var(--fg)] flex items-center gap-2 font-mono tabular-nums">
                          <Clock className="h-4 w-4 text-[var(--muted)]" /> {overallStats.totalClasses}
                        </div>
                      </div>
                      <div className="bg-[var(--sub)] border border-[var(--border)] rounded-[12px] p-3.5">
                        <div className="text-[var(--muted)] text-xs font-medium mb-1">Presents</div>
                        <div className="text-lg font-bold text-[var(--fg)] flex items-center gap-2 font-mono tabular-nums">
                          <Check className="h-4 w-4 text-emerald-500" /> {overallStats.totalPresents}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="h-12 w-12 bg-[var(--sub)] rounded-[12px] flex items-center justify-center shrink-0 border border-[var(--border)] mb-4 text-[var(--fg)]">
                        <Award className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-semibold text-[var(--muted)]">Expected Continuous Assessment Marks</span>
                      <div className="text-3xl sm:text-4xl font-extrabold text-[var(--fg)] font-display mt-1 mb-2 tabular-nums">
                        {overallStats.totalMarks} <span className="text-sm text-[var(--muted)] font-normal font-sans">/ {overallStats.activeCoursesCount * 7} max</span>
                      </div>
                      <p className="text-xs text-[var(--muted)] leading-relaxed">
                        Continuous assessment marks earned based on current attendance across {overallStats.activeCoursesCount} tracked courses.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Manage Records Block */}
                <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 shadow-xs">
                  <h3 className="font-bold text-base mb-4 text-[var(--fg)] font-display">Manage Course Records</h3>
                  <div className="space-y-2.5">
                     {Array.from(new Set(activeClasses.map(c => c.courseCode))).filter(Boolean).map(courseCode => {
                       const course = activeClasses.find(c => c.courseCode === courseCode);
                       const record = attendanceRecords[courseCode as string];
                       if (!record || (record.present === 0 && record.absent === 0)) return null;

                       return (
                         <div key={courseCode} className="flex items-center justify-between bg-[var(--sub)] border border-[var(--border)] p-3.5 rounded-[12px]">
                           <div className="min-w-0 flex-1">
                             <p className="text-xs sm:text-sm font-semibold truncate pr-4 text-[var(--fg)]">{course?.courseName || courseCode}</p>
                             <p className="text-xs font-mono text-[var(--muted)] mt-0.5">{courseCode}</p>
                           </div>
                           <button 
                              onClick={() => resetCourse(courseCode as string)}
                              className="h-8 w-8 flex items-center justify-center rounded-[8px] bg-[var(--card)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors shrink-0 cursor-pointer"
                              title="Reset Course Attendance"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                         </div>
                       )
                     })}
                  </div>
                </div>

                {/* Official Scale */}
                <div className="bg-[var(--card)] border border-[var(--border)] rounded-[18px] p-6 shadow-xs space-y-4">
                  <div>
                    <h3 className="font-bold text-base text-[var(--fg)] font-display">DIU Attendance Grading Policy</h3>
                    <p className="text-xs text-[var(--muted)] mt-0.5">Continuous assessment marks breakdown as per Daffodil International University guidelines:</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">90% to 100%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">7 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">85% to 89%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">6 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">80% to 84%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">5 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">75% to 79%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">4 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">70% to 74%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">3 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">65% to 69%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">2 Marks</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">60% to 64%</span>
                      <span className="font-bold text-[var(--fg)] font-mono text-sm">1 Mark</span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[var(--sub)] border border-[var(--border)]">
                      <span className="text-[var(--muted)] block">Below 60%</span>
                      <span className="font-bold text-rose-500 font-mono text-sm">0 Marks</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
