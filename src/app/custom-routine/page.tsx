"use client";

import { useState, useMemo, useEffect } from "react";
import { usePersonalization } from "@/hooks/use-personalization";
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

interface CourseGroup {
  key: string;
  courseCode: string;
  courseName: string;
  isLab: boolean;
  color: string;
  teacher: string;
  rooms: string[];
  days: string[];
  slots: (ClassEntry & { inRoutine: boolean })[];
  allInRoutine: boolean;
  someInRoutine: boolean;
}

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
  const { versionId } = useLiveVersionId(department?.id || "swe");
  const { directory, loading: dirLoading } = useDirectory(versionId);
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
  const { classes: availableClasses, loading: classesLoading } = useClasses(
    versionId,
    batch,
    section
  );

  // Group available classes by unique course in this section to prevent duplicates
  const courseGroups = useMemo(() => {
    const map = new Map<string, CourseGroup>();

    availableClasses.forEach((raw) => {
      const c = {
        ...raw,
        dept: deptId,
        batch: batch,
        section: section,
        courseName: resolveCourseTitle(raw.courseCode, mappings, raw.courseName),
      };

      const rawCode = (c.courseCode || "").trim().toUpperCase() || "CLASS";
      const title = c.courseName || rawCode;
      const isLab = Boolean(
        title.toLowerCase().includes("lab") ||
        (c.room && c.room.toLowerCase().includes("lab")) ||
        rawCode.endsWith("L")
      );
      // Group key unites multiple sessions of the same course in this section
      const groupKey = `${rawCode}_${isLab ? "LAB" : "THEORY"}`;

      const inRoutine = cart.some((x) => x.id === c.id);
      const slotWithStatus = { ...c, inRoutine };

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          key: groupKey,
          courseCode: c.courseCode || rawCode,
          courseName: title,
          isLab,
          color: getCourseColor(c.courseCode),
          teacher: c.teacher || c.teacherInitials || "",
          rooms: c.room ? [c.room] : [],
          days: [c.day],
          slots: [slotWithStatus],
          allInRoutine: inRoutine,
          someInRoutine: inRoutine,
        });
      } else {
        const g = map.get(groupKey)!;
        g.slots.push(slotWithStatus);
        if (c.room && !g.rooms.includes(c.room)) g.rooms.push(c.room);
        if (c.day && !g.days.includes(c.day)) g.days.push(c.day);
        if (!g.teacher && (c.teacher || c.teacherInitials)) {
          g.teacher = c.teacher || c.teacherInitials || "";
        }
      }
    });

    map.forEach((g) => {
      g.slots.sort(
        (a, b) =>
          DAY_ORDER.indexOf(a.day as DayName) - DAY_ORDER.indexOf(b.day as DayName) ||
          timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
      );
      g.allInRoutine = g.slots.length > 0 && g.slots.every((s) => s.inRoutine);
      g.someInRoutine = g.slots.some((s) => s.inRoutine);
    });

    return Array.from(map.values());
  }, [availableClasses, deptId, batch, section, mappings, cart]);

  // Filtered course groups by search query
  const filteredCourseGroups = useMemo(() => {
    if (!searchQuery.trim()) return courseGroups;
    const lowerQ = searchQuery.toLowerCase().trim();
    return courseGroups.filter(
      (g) =>
        g.courseCode.toLowerCase().includes(lowerQ) ||
        g.courseName.toLowerCase().includes(lowerQ) ||
        g.teacher.toLowerCase().includes(lowerQ) ||
        g.rooms.some((r) => r.toLowerCase().includes(lowerQ))
    );
  }, [courseGroups, searchQuery]);

  // Count available unique courses by day
  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredCourseGroups.forEach((g) => {
      g.days.forEach((day) => {
        counts[day] = (counts[day] || 0) + 1;
      });
    });
    return counts;
  }, [filteredCourseGroups]);

  // Displayed course groups filtered by selected day
  const displayedGroups = useMemo(() => {
    if (selectedDay === "All") return filteredCourseGroups;
    return filteredCourseGroups.filter((g) => g.days.includes(selectedDay));
  }, [filteredCourseGroups, selectedDay]);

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

  const handleToggleCourse = (group: CourseGroup) => {
    if (group.allInRoutine) {
      // Remove all slots of this course from cart
      const slotIds = new Set(group.slots.map((s) => s.id));
      setCart((prev) => prev.filter((c) => !slotIds.has(c.id)));
      setSavedSuccess(false);
      toast(`Removed ${group.courseCode} from your routine`);
    } else {
      // Add all slots of this course to cart
      const existingIds = new Set(cart.map((c) => c.id));
      const toAdd = group.slots.filter((s) => !existingIds.has(s.id));
      setCart((prev) => [...prev, ...toAdd]);
      setSavedSuccess(false);

      // Check for schedule clashes among the added slots
      const newCart = [...cart, ...toAdd];
      const clash = toAdd.find((slot) => {
        const sStart = timeToMinutes(slot.startTime);
        const sEnd = timeToMinutes(slot.endTime);
        return newCart.some(
          (existing) =>
            existing.id !== slot.id &&
            existing.day === slot.day &&
            sStart < timeToMinutes(existing.endTime) &&
            timeToMinutes(existing.startTime) < sEnd
        );
      });

      if (clash) {
        toast.warning(
          `Schedule clash: ${group.courseCode} overlaps with another class on ${clash.day}`
        );
      } else {
        toast.success(
          `Added ${group.courseCode} (${group.slots.length} ${
            group.slots.length === 1 ? "class" : "classes"
          }) to your routine`
        );
      }
    }
  };

  const handleToggleSlot = (slot: ClassEntry, courseCode: string) => {
    const exists = cart.some((c) => c.id === slot.id);
    if (exists) {
      setCart((prev) => prev.filter((c) => c.id !== slot.id));
      setSavedSuccess(false);
      toast(`Removed ${courseCode} (${slot.day})`);
    } else {
      setCart((prev) => [...prev, slot]);
      setSavedSuccess(false);
      toast.success(`Added ${courseCode} (${slot.day})`);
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
                All <em>{filteredCourseGroups.length}</em>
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

            {/* Courses List - Unified Course Cards (No Duplicates) */}
            <div className="cr-ls" id="ls">
              {classesLoading ? (
                <div className="cr-em">
                  <b>Loading classes...</b>
                  <p>Fetching scheduled timetable from DIUSync</p>
                </div>
              ) : displayedGroups.length === 0 ? (
                <div className="cr-em">
                  <b>No classes found</b>
                  <p>Try picking another department, batch or section</p>
                </div>
              ) : (
                displayedGroups.map((group) => {
                  const isCardIn = group.allInRoutine;
                  return (
                    <div
                      key={group.key}
                      className={`cr-c ${isCardIn ? "in" : ""}`}
                      style={{ "--k": group.color } as React.CSSProperties}
                    >
                      {/* Schedule Slot Tags */}
                      <div className="cr-t">
                        {group.slots.map((s) => {
                          const isSlotActive = selectedDay === "All" || selectedDay === s.day;
                          return (
                            <span
                              key={s.id}
                              className={`cr-tm transition-opacity ${s.inRoutine ? "font-bold text-[var(--fg)]" : ""}`}
                              style={{ opacity: isSlotActive ? 1 : 0.65, cursor: "pointer" }}
                              title={`Click to ${s.inRoutine ? "remove" : "add"} only ${s.day} session`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleSlot(s, group.courseCode);
                              }}
                              role="button"
                              tabIndex={0}
                            >
                              <span className={`cr-dd ${s.inRoutine ? "opacity-100" : "opacity-90"}`}>
                                {s.day.slice(0, 3).toUpperCase()}
                              </span>
                              <Clock className="i" />
                              {s.startTime} - {s.endTime}
                              {s.room && ` · ${s.room}`}
                            </span>
                          );
                        })}
                      </div>

                      {/* Official Course Name from Question Bank & Catalog */}
                      <h3>{group.courseName}</h3>

                      {/* Course Code & Meta Badges */}
                      <div className="cr-cd">
                        <span className="cd">{group.courseCode}</span>
                        {group.rooms.length > 0 && (
                          <span className="cr-ch">
                            <DoorClosed className="i" />
                            {group.rooms.join(", ")}
                          </span>
                        )}
                        {group.teacher && (
                          <span className="cr-ch">
                            <GraduationCap className="i" />
                            {group.teacher}
                          </span>
                        )}
                        {group.isLab && <span className="cr-un">LAB</span>}
                        {group.slots.length > 1 && (
                          <span className="cr-ch" style={{ fontSize: "12px", opacity: 0.85 }}>
                            {group.slots.length} classes/wk
                          </span>
                        )}
                      </div>

                      {/* Add/Remove Entire Course Button */}
                      <button
                        type="button"
                        className="cr-ad"
                        onClick={() => handleToggleCourse(group)}
                        aria-label={isCardIn ? `Remove ${group.courseCode}` : `Add ${group.courseCode}`}
                        title={isCardIn ? `Remove ${group.courseCode} from routine` : `Add all ${group.slots.length} sessions to routine`}
                      >
                        {isCardIn ? (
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
