"use client";

import { useState, useMemo, useEffect } from "react";
import { usePersonalization } from "@/hooks/use-personalization";
import { useBbaClassDirectory, useBbaClassRoutine } from "@/hooks/use-bba-routine";
import {
  isLiveDeptId,
  useDeptRoutineDirectory,
  useDeptRoutine,
} from "@/hooks/use-dept-routine";
import {
  useDepartments,
  useLiveVersionId,
  useDirectory,
  useClasses,
  useCourseMappings,
} from "@/lib/db";
import { formatDeptName, findDepartment } from "@/lib/departments";
import { resolveCourseTitle } from "@/lib/course-catalog";
import { ClassEntry, DayName, DAY_ORDER } from "@/lib/types";
import {
  Columns3,
  Search,
  Calendar,
  BookOpen,
  CheckCircle2,
  Clock,
  DoorClosed,
  GraduationCap,
  Plus,
  Check,
  Trash2,
  Save,
  Download,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { timeToMinutes } from "@/lib/normalize";
import { useTrackVisit } from "@/lib/analytics";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import { SiteFooter } from "@/components/SiteFooter";
import { toast } from "sonner";
import "./custom-routine.css";

const COURSE_COLORS: Record<string, string> = {
  SE: "#2563eb",
  CSE: "#0d9488",
  MAT: "#10b981",
  PHY: "#8b5cf6",
  ENG: "#f59e0b",
  AOL: "#f97316",
  BNS: "#64748b",
  ACT: "#0891b2",
  ECO: "#db2777",
};

function getCourseColor(code?: string | null): string {
  if (!code) return "#2563eb";
  const prefix = code.replace(/[^A-Za-z]/g, "").toUpperCase();
  for (const [k, c] of Object.entries(COURSE_COLORS)) {
    if (prefix.startsWith(k)) return c;
  }
  return "#2563eb";
}

function exportToIcs(classes: ClassEntry[]) {
  const DAY_TO_BYDAY: Record<string, string> = {
    Saturday: "SA",
    Sunday: "SU",
    Monday: "MO",
    Tuesday: "TU",
    Wednesday: "WE",
    Thursday: "TH",
    Friday: "FR",
  };
  const DAY_TO_JS_DAY: Record<string, number> = {
    Saturday: 6,
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
  };
  const pad = (n: number) => ("0" + n).slice(-2);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DIU Sync//Custom routine//EN",
  ];
  classes.forEach((c, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const targetDay = DAY_TO_JS_DAY[c.day] ?? 0;
    d.setDate(d.getDate() + ((targetDay - d.getDay() + 7) % 7));
    const ds = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    const startMins = timeToMinutes(c.startTime);
    const endMins = timeToMinutes(c.endTime);
    const startStr = `${pad(Math.floor(startMins / 60))}${pad(startMins % 60)}00`;
    const endStr = `${pad(Math.floor(endMins / 60))}${pad(endMins % 60)}00`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:diusync-cr-${i}-${Date.now()}@diusync`,
      `DTSTAMP:${ds}T000000`,
      `DTSTART:${ds}T${startStr}`,
      `DTEND:${ds}T${endStr}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${DAY_TO_BYDAY[c.day] || "SA"}`,
      `SUMMARY:${c.courseCode || ""} ${(c.courseName || "").replace(/[,;]/g, " ")}`,
      `LOCATION:${c.room || ""}`,
      `DESCRIPTION:Teacher ${c.teacher || c.teacherInitials || ""} - Batch ${c.batch || ""}-${c.section || ""}`,
      "END:VEVENT"
    );
  });
  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "custom-routine.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
  toast.success("Calendar file (.ics) downloaded");
}

export default function CustomRoutineBuilder() {
  useTrackVisit();
  const { savedCustomClasses, saveCustomClasses, isLoaded } = usePersonalization();
  const { departments, loading: deptsLoading } = useDepartments();

  const [deptId, setDeptId] = useState<string>("swe");
  const [batch, setBatch] = useState<string>("");
  const [section, setSection] = useState<string>("");
  const [cart, setCart] = useState<ClassEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("All");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"find" | "routine">("find");

  // Initialize cart from saved state
  useEffect(() => {
    if (isLoaded && savedCustomClasses) {
      setCart(savedCustomClasses);
    }
  }, [isLoaded, savedCustomClasses]);

  const department = findDepartment(departments, deptId);
  const isBba = (department?.id || "").toLowerCase() === "bba";
  const isLiveDept = isLiveDeptId(department?.id);
  const { versionId } = useLiveVersionId(isBba || isLiveDept ? "" : department?.id || "swe");
  const { directory: fbDirectory, loading: fbDirLoading } = useDirectory(
    isBba || isLiveDept ? null : versionId
  );
  const { directory: bbaDirectory, loading: bbaDirLoading } = useBbaClassDirectory({
    enabled: isBba,
  });
  const { directory: liveDirectory, loading: liveDirLoading } = useDeptRoutineDirectory(
    department?.id || "",
    { enabled: isLiveDept }
  );
  const directory = isBba ? bbaDirectory : isLiveDept ? liveDirectory : fbDirectory;
  const dirLoading = isBba ? bbaDirLoading : isLiveDept ? liveDirLoading : fbDirLoading;
  const { mappings } = useCourseMappings(department?.id || "swe");

  // Available batches and sections
  const batches = useMemo(() => {
    const rawBatches = Object.keys(directory || {});
    return rawBatches.sort((a, b) => {
      const numA = parseInt(a, 10);
      const numB = parseInt(b, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numB - numA;
      return b.localeCompare(a);
    });
  }, [directory]);

  const sections = useMemo(() => {
    return directory?.[batch] || [];
  }, [directory, batch]);

  // Automatically select first batch/section when available
  useEffect(() => {
    if (batches.length > 0 && (!batch || !batches.includes(batch))) {
      setBatch(batches[0]);
    }
  }, [batches, batch]);

  useEffect(() => {
    if (sections.length > 0 && (!section || !sections.includes(section))) {
      setSection(sections[0]);
    }
  }, [sections, section]);

  // Load classes for selected batch/section
  const { classes: fbAvailableClasses, loading: fbClassesLoading } = useClasses(
    isBba || isLiveDept ? null : versionId,
    batch,
    section
  );
  const { classes: bbaAvailableClasses, loading: bbaClassesLoading } = useBbaClassRoutine(
    batch,
    section,
    { enabled: isBba }
  );
  const { classes: liveAvailableClasses, loading: liveClassesLoading } = useDeptRoutine(
    department?.id || "",
    batch,
    section,
    { enabled: isLiveDept }
  );
  const availableClasses = isBba
    ? bbaAvailableClasses
    : isLiveDept
      ? liveAvailableClasses
      : fbAvailableClasses;
  const classesLoading = isBba
    ? bbaClassesLoading
    : isLiveDept
      ? liveClassesLoading
      : fbClassesLoading;

  // Mapped and filtered classes
  const filteredAvailableClasses = useMemo(() => {
    const mapped = availableClasses.map((c) => ({
      ...c,
      dept: deptId,
      batch: batch,
      section: section,
      courseName: resolveCourseTitle(c.courseCode, mappings, c.courseName),
    }));

    // Sort chronologically by day and start time
    mapped.sort(
      (a, b) =>
        DAY_ORDER.indexOf(a.day as DayName) - DAY_ORDER.indexOf(b.day as DayName) ||
        timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );

    if (!searchQuery.trim()) return mapped;
    const lowerQ = searchQuery.toLowerCase().trim();
    return mapped.filter(
      (c) =>
        c.courseName?.toLowerCase().includes(lowerQ) ||
        c.courseCode?.toLowerCase().includes(lowerQ) ||
        c.teacher?.toLowerCase().includes(lowerQ) ||
        c.teacherInitials?.toLowerCase().includes(lowerQ) ||
        c.room?.toLowerCase().includes(lowerQ)
    );
  }, [availableClasses, searchQuery, mappings, deptId, batch, section]);

  // Count available classes by day
  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredAvailableClasses.forEach((c) => {
      counts[c.day] = (counts[c.day] || 0) + 1;
    });
    return counts;
  }, [filteredAvailableClasses]);

  // Displayed classes filtered by selected day
  const displayedClasses = useMemo(() => {
    if (selectedDay === "All") return filteredAvailableClasses;
    return filteredAvailableClasses.filter((c) => c.day === selectedDay);
  }, [filteredAvailableClasses, selectedDay]);

  // Clash detection in cart
  const { clashes, clashList } = useMemo(() => {
    const bad: Record<string, ClassEntry> = {};
    const pairs: { a: ClassEntry; b: ClassEntry }[] = [];
    for (let i = 0; i < cart.length; i++) {
      for (let j = i + 1; j < cart.length; j++) {
        const a = cart[i];
        const b = cart[j];
        if (a.day !== b.day) continue;
        const aStart = timeToMinutes(a.startTime);
        const aEnd = timeToMinutes(a.endTime);
        const bStart = timeToMinutes(b.startTime);
        const bEnd = timeToMinutes(b.endTime);
        if (aStart < bEnd && bStart < aEnd) {
          bad[a.id] = b;
          bad[b.id] = a;
          pairs.push({ a, b });
        }
      }
    }
    return { clashes: bad, clashList: pairs };
  }, [cart]);

  // Group cart classes by day
  const groupedCart = useMemo(() => {
    const groups: Record<string, ClassEntry[]> = {};
    cart.forEach((c) => {
      if (!groups[c.day]) groups[c.day] = [];
      groups[c.day].push(c);
    });

    for (const d of Object.keys(groups)) {
      groups[d].sort(
        (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
      );
    }
    return groups;
  }, [cart]);

  // Cart counts per day for week mini-chart
  const cartDayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    cart.forEach((c) => {
      counts[c.day] = (counts[c.day] || 0) + 1;
    });
    return counts;
  }, [cart]);

  const dayClashes = useMemo(() => {
    const badDays: Record<string, boolean> = {};
    clashList.forEach((p) => {
      badDays[p.a.day] = true;
    });
    return badDays;
  }, [clashList]);

  const activeDaysCount = useMemo(() => {
    return Object.keys(groupedCart).filter((d) => groupedCart[d].length > 0).length;
  }, [groupedCart]);

  const handleToggleClass = (cls: ClassEntry) => {
    const exists = cart.some((c) => c.id === cls.id);
    if (exists) {
      setCart((prev) => prev.filter((c) => c.id !== cls.id));
      setSavedSuccess(false);
      toast("Class removed from routine");
    } else {
      // Check if this class causes a new clash
      const cStart = timeToMinutes(cls.startTime);
      const cEnd = timeToMinutes(cls.endTime);
      const clash = cart.find((existing) => {
        if (existing.day !== cls.day) return false;
        const eStart = timeToMinutes(existing.startTime);
        const eEnd = timeToMinutes(existing.endTime);
        return cStart < eEnd && eStart < cEnd;
      });

      setCart((prev) => [...prev, cls]);
      setSavedSuccess(false);

      if (clash) {
        toast.warning(
          `Heads up: this class overlaps with ${clash.courseCode || "another class"} on ${cls.day}`
        );
      } else {
        toast.success(`Added ${cls.courseCode || "class"} to your routine`);
      }
    }
  };

  const handleRemoveClass = (clsId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== clsId));
    setSavedSuccess(false);
    toast("Class removed from routine");
  };

  const handleClearCart = () => {
    if (confirm("Are you sure you want to clear your custom routine?")) {
      setCart([]);
      saveCustomClasses([]);
      setSavedSuccess(false);
      toast("Routine cleared");
    }
  };

  const handleSave = () => {
    saveCustomClasses(cart);
    setSavedSuccess(true);
    toast.success("Routine saved on this device!");
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const isLoading = useMinLoadingTime(!isLoaded || deptsLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="w-full bg-[var(--bg)] text-[var(--fg)] pb-24">
      <div className="w">
        {/* Top Header */}
        <div className="cr-h">
          <div>
            <span className="cr-ey">
              <Columns3 className="i" />
              Timetable builder
            </span>
            <h1>
              Custom <mark>routine</mark>
            </h1>
            <p className="cr-ld">
              Mix and match classes from different batches and sections to build your personalized routine.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={cart.length === 0}
            className={`cr-sv ${savedSuccess && cart.length > 0 ? "ok" : ""}`}
          >
            {savedSuccess && cart.length > 0 ? (
              <Check className="i" />
            ) : (
              <Save className="i" />
            )}
            <span>{savedSuccess && cart.length > 0 ? "Saved" : "Save my routine"}</span>
          </button>
        </div>

        {/* Mobile Panel Toggle Bar */}
        <div className="cr-mt" role="group" aria-label="Panel">
          <button
            type="button"
            data-p="f"
            aria-pressed={mobilePanel === "find"}
            onClick={() => setMobilePanel("find")}
          >
            <Search className="i" />
            Find classes
          </button>
          <button
            type="button"
            data-p="r"
            aria-pressed={mobilePanel === "routine"}
            onClick={() => setMobilePanel("routine")}
          >
            <Calendar className="i" />
            My routine
            <em id="mc">{cart.length}</em>
          </button>
        </div>

        {/* Main 2-Column Layout */}
        <div className="cr-lay">
          {/* Left Column: Find Classes */}
          <section className={`cr-p ${mobilePanel === "routine" ? "max-lg:hidden" : ""}`} id="pf">
            <div className="cr-ph">
              <h2>
                <BookOpen className="i" />
                Find classes
              </h2>
            </div>

            {/* Department, Batch, Section Dropdowns */}
            <div className="cr-fl">
              <div className="cr-f">
                <label htmlFor="fd">Dept</label>
                <div className="cr-sel">
                  <select
                    id="fd"
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {formatDeptName(d)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              <div className="cr-f">
                <label htmlFor="fb">Batch</label>
                <div className="cr-sel">
                  <select
                    id="fb"
                    value={batch}
                    disabled={dirLoading}
                    onChange={(e) => setBatch(e.target.value)}
                  >
                    {batches.length === 0 ? (
                      <option value="">No batches</option>
                    ) : (
                      batches.map((b) => (
                        <option key={b} value={b}>
                          Batch {b}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>

              <div className="cr-f">
                <label htmlFor="fs">Section</label>
                <div className="cr-sel">
                  <select
                    id="fs"
                    value={section}
                    disabled={dirLoading || !batch}
                    onChange={(e) => setSection(e.target.value)}
                  >
                    {sections.length === 0 ? (
                      <option value="">-</option>
                    ) : (
                      sections.map((s) => (
                        <option key={s} value={s}>
                          Sec {s}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown className="i" />
                </div>
              </div>
            </div>

            {/* Search Input */}
            <label className="cr-sf">
              <Search className="i" />
              <input
                id="fq"
                autoComplete="off"
                placeholder="Search code, name or teacher"
                aria-label="Search classes"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>

            {/* Day Filter Pills */}
            <div className="cr-dy" role="group" aria-label="Day">
              <button
                type="button"
                aria-pressed={selectedDay === "All"}
                onClick={() => setSelectedDay("All")}
              >
                All <em>{filteredAvailableClasses.length}</em>
              </button>
              {DAY_ORDER.map((day) => {
                const count = dayCounts[day] || 0;
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selectedDay === day}
                    onClick={() => setSelectedDay(day)}
                  >
                    {day.slice(0, 3)} <em>{count}</em>
                  </button>
                );
              })}
            </div>

            {/* Classes List - Single Clean Time Tag Per Card */}
            <div className="cr-ls" id="ls">
              {classesLoading ? (
                <div className="cr-em">
                  <b>Loading classes...</b>
                  <p>Fetching scheduled timetable from DIUSync</p>
                </div>
              ) : displayedClasses.length === 0 ? (
                <div className="cr-em">
                  <b>No classes found</b>
                  <p>Try picking another department, batch or section</p>
                </div>
              ) : (
                displayedClasses.map((cls) => {
                  const inRoutine = cart.some((c) => c.id === cls.id);
                  const courseColor = getCourseColor(cls.courseCode);
                  const isLab = Boolean(
                    cls.courseName?.toLowerCase().includes("lab") ||
                    (cls.room && cls.room.toLowerCase().includes("lab")) ||
                    (cls.courseCode && cls.courseCode.toUpperCase().endsWith("L"))
                  );

                  return (
                    <div
                      key={cls.id}
                      className={`cr-c ${inRoutine ? "in" : ""}`}
                      style={{ "--k": courseColor } as React.CSSProperties}
                    >
                      {/* Exact 1:1 Single Day & Time Row */}
                      <div className="cr-t">
                        <span className="cr-dd">
                          {cls.day.slice(0, 3).toUpperCase()}
                        </span>
                        <span className="cr-tm">
                          <Clock className="i" />
                          {cls.startTime} - {cls.endTime}
                        </span>
                      </div>

                      {/* Official Course Name from Question Bank & Catalog */}
                      <h3>{cls.courseName || cls.courseCode || "Class"}</h3>

                      {/* Course Code & Meta Badges */}
                      <div className="cr-cd">
                        <span className="cd">{cls.courseCode}</span>
                        {cls.room && (
                          <span className="cr-ch">
                            <DoorClosed className="i" />
                            {cls.room}
                          </span>
                        )}
                        {(cls.teacher || cls.teacherInitials) && (
                          <span className="cr-ch">
                            <GraduationCap className="i" />
                            {cls.teacher || cls.teacherInitials}
                          </span>
                        )}
                        {isLab && <span className="cr-un">LAB</span>}
                      </div>

                      {/* Toggle Class Action Button */}
                      <button
                        type="button"
                        className="cr-ad"
                        onClick={() => handleToggleClass(cls)}
                        aria-label={inRoutine ? "Remove class" : "Add class"}
                        title={inRoutine ? `Remove ${cls.courseCode} (${cls.day})` : `Add ${cls.courseCode} (${cls.day})`}
                      >
                        {inRoutine ? (
                          <Check className="i" />
                        ) : (
                          <Plus className="i" />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: My Routine */}
          <section className={`cr-p cr-r ${mobilePanel === "find" ? "max-lg:hidden" : ""}`} id="pr">
            <div className="cr-ph">
              <h2>
                <CheckCircle2 className="i" />
                My routine
              </h2>
              <span className="cr-cn" id="cn">
                {cart.length} {cart.length === 1 ? "class" : "classes"}
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="cr-emc">
                <div className="ic">
                  <Calendar className="i" />
                </div>
                <b>Your routine is empty</b>
                <p>Add classes from the left panel to build your timetable.</p>
              </div>
            ) : (
              <div id="rb">
                {/* 7-Day Mini Chart */}
                <div className="cr-wk">
                  {DAY_ORDER.map((day) => {
                    const count = cartDayCounts[day] || 0;
                    const hasClash = dayClashes[day];
                    return (
                      <div
                        key={day}
                        className={`cr-wd ${count > 0 ? "on" : ""} ${hasClash ? "bad" : ""
                          }`}
                      >
                        <small>{day.slice(0, 3)}</small>
                        <b>{count}</b>
                      </div>
                    );
                  })}
                </div>

                {/* Summary Info */}
                <div className="cr-sm">
                  <span>
                    Total <b>{cart.length} classes</b> across{" "}
                    <b>{activeDaysCount} days</b>
                  </span>
                </div>

                {/* Schedule Conflict Warning */}
                {clashList.length > 0 && (
                  <div className="cr-wr">
                    <AlertTriangle className="i shrink-0" />
                    <div>
                      <strong>Schedule conflict detected!</strong>
                      <p className="text-xs mt-0.5">
                        {clashList[0].a.courseCode} overlaps with{" "}
                        {clashList[0].b.courseCode} on {clashList[0].a.day} (
                        {clashList[0].a.startTime} - {clashList[0].a.endTime}).
                      </p>
                    </div>
                  </div>
                )}

                {/* Classes Grouped by Day */}
                {DAY_ORDER.map((day) => {
                  const dayClasses = groupedCart[day];
                  if (!dayClasses || dayClasses.length === 0) return null;
                  return (
                    <div key={day}>
                      <div className="cr-dh">
                        <b>{day}</b>
                        <span>{dayClasses.length}</span>
                        <i />
                      </div>
                      {dayClasses.map((cls) => {
                        const isBad = !!clashes[cls.id];
                        const courseColor = getCourseColor(cls.courseCode);
                        return (
                          <div
                            key={cls.id}
                            className={`cr-it ${isBad ? "bad" : ""}`}
                            style={
                              { "--k": courseColor } as React.CSSProperties
                            }
                          >
                            <b>
                              {cls.courseCode}
                              {cls.courseName && ` · ${cls.courseName}`}
                            </b>
                            <small>
                              {cls.startTime} - {cls.endTime}
                              {cls.room && ` · ${cls.room}`}
                              {(cls.teacher || cls.teacherInitials) &&
                                ` · ${cls.teacher || cls.teacherInitials}`}
                              {(cls.batch || cls.section) &&
                                ` · Batch ${cls.batch || ""}-${cls.section || ""}`}
                            </small>
                            <button
                              type="button"
                              className="rm"
                              onClick={() => handleRemoveClass(cls.id)}
                              aria-label={`Remove ${cls.courseCode}`}
                            >
                              <Trash2 className="i" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {/* Bottom Action Buttons */}
                <div className="cr-ac">
                  <button type="button" onClick={() => exportToIcs(cart)}>
                    <Download className="i" />
                    Calendar file
                  </button>
                  <button type="button" onClick={handleClearCart}>
                    <Trash2 className="i" />
                    Clear all
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
