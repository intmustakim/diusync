"use client";

import { useMemo, useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { SiteFooter } from "@/components/SiteFooter";
import {
  useGlobalLiveVersionIds,
  useAllGlobalClasses,
  useSiteConfig,
  useDepartments,
  useTeachers,
  useAllCourseMappings,
} from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { DAY_ORDER } from "@/lib/types";
import { timeToMinutes, todayName } from "@/lib/normalize";
import {
  Building,
  Building2,
  DoorOpen,
  CalendarClock,
  Calendar,
  Clock,
  Check,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

import { PageLoader } from "@/components/PageLoader";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { RoomStatusPanel } from "@/components/empty-rooms/RoomStatusPanel";

const TIME_RANGES = [
  { label: "08:30 AM - 10:00 AM", start: "08:30 AM", end: "10:00 AM" },
  { label: "10:00 AM - 11:30 AM", start: "10:00 AM", end: "11:30 AM" },
  { label: "11:30 AM - 01:00 PM", start: "11:30 AM", end: "01:00 PM" },
  { label: "01:00 PM - 02:30 PM", start: "01:00 PM", end: "02:30 PM" },
  { label: "02:30 PM - 04:00 PM", start: "02:30 PM", end: "04:00 PM" },
  { label: "04:00 PM - 05:30 PM", start: "04:00 PM", end: "05:30 PM" },
  { label: "05:30 PM - 07:00 PM", start: "05:30 PM", end: "07:00 PM" },
];

function EmptyRoomsContent() {
  const searchParams = useSearchParams();

  const initialTabParam = searchParams.get("tab") === "room-status" ? "room-status" : "empty-rooms";
  const initialRoomParam = searchParams.get("room") || "";
  const initialDayParam = searchParams.get("day") || "";

  const [activeTab, setActiveTab] = useState<string>(initialTabParam);
  const [selectedRoomForStatus, setSelectedRoomForStatus] = useState<string>(initialRoomParam);

  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes, loading: classesLoading } = useAllGlobalClasses(versionIds);
  const { departments } = useDepartments();
  const { teachers } = useTeachers();
  const { mappings: courseMappings } = useAllCourseMappings();

  const currentToday = todayName();
  const [selectedDay, setSelectedDay] = useState<string>(initialDayParam || currentToday);
  const [selectedTimeIndex, setSelectedTimeIndex] = useState<string>("0");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  // Keep state synced with URL search params if user navigates back/forward
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "room-status" || tabParam === "empty-rooms") {
      setActiveTab(tabParam);
    }
    const r = searchParams.get("room");
    if (r) {
      setSelectedRoomForStatus(r);
    }
    const d = searchParams.get("day");
    if (d) {
      setSelectedDay(d);
    }
  }, [searchParams]);

  // Update tab in URL query without page reload
  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", newTab);
      window.history.replaceState({}, "", url.toString());
    }
  };

  // Jump from an empty room card directly into the Room Status tab
  const handleViewRoomSchedule = (room: string) => {
    setSelectedRoomForStatus(room);
    setActiveTab("room-status");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "room-status");
      url.searchParams.set("room", room);
      url.searchParams.set("day", selectedDay);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const startTime = TIME_RANGES[Number(selectedTimeIndex)].start;
  const endTime = TIME_RANGES[Number(selectedTimeIndex)].end;

  const { allRooms, emptyRooms, allDepartments, loading } = useMemo(() => {
    if (versionLoading || classesLoading) {
      return { allRooms: [], emptyRooms: [], allDepartments: [], loading: true };
    }

    const uniqueDepts = new Set<string>();
    const roomDepts = new Map<string, Set<string>>();

    classes.forEach((c) => {
      if (c.department) uniqueDepts.add(c.department);
      if (c.room && c.room.toLowerCase() !== "tba") {
        if (!roomDepts.has(c.room)) roomDepts.set(c.room, new Set());
        if (c.department) roomDepts.get(c.room)!.add(c.department);
      }
    });

    const depts = Array.from(uniqueDepts).sort((a, b) => {
      if (a.toLowerCase() === "swe" && b.toLowerCase() !== "swe") return -1;
      if (b.toLowerCase() === "swe" && a.toLowerCase() !== "swe") return 1;
      return a.localeCompare(b);
    });

    const all = Array.from(roomDepts.keys())
      .filter((r) => selectedDepartment === "all" || roomDepts.get(r)!.has(selectedDepartment))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

    // Calculate occupied rooms in the selected time slot
    const qStart = timeToMinutes(startTime);
    const qEnd = timeToMinutes(endTime);

    const occupied = new Set<string>();
    classes.forEach((c) => {
      if (c.day !== selectedDay || !c.room || !c.startTime || !c.endTime) return;

      const cStart = timeToMinutes(c.startTime);
      const cEnd = timeToMinutes(c.endTime);

      // Overlap condition
      if (Math.max(qStart, cStart) < Math.min(qEnd, cEnd)) {
        occupied.add(c.room);
      }
    });

    const empty = all.filter((r) => !occupied.has(r));
    return { allRooms: all, emptyRooms: empty, allDepartments: depts, loading: false };
  }, [classes, versionLoading, classesLoading, selectedDay, startTime, endTime, selectedDepartment]);

  const isLoading = useMinLoadingTime(loading || versionLoading || classesLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="flex-1 w-full pb-16">
        <div className="w">
          {/* Unified Page Header matching design system */}
          <div className="ph">
            <span className="ey">
              <Building2 className="i w-4 h-4" strokeWidth={1.7} />
              Campus classroom navigator
            </span>
            <h1>Empty Rooms &amp; Status</h1>
            <p>
              Discover vacant classrooms across DIU campus towers in real-time or look up any room&apos;s full daily class schedule.
            </p>
          </div>

          {/* Segmented Tab Controls matching design system */}
          <div className="pt mt-6 mb-8 max-w-md mx-auto">
            <div className="seg w-full">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "empty-rooms"}
                onClick={() => handleTabChange("empty-rooms")}
                className="inline-flex items-center justify-center gap-2"
              >
                <DoorOpen className="w-4 h-4" />
                Empty Rooms
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "room-status"}
                onClick={() => handleTabChange("room-status")}
                className="inline-flex items-center justify-center gap-2"
              >
                <CalendarClock className="w-4 h-4" />
                Room Status
              </button>
            </div>
          </div>

          {/* Tab 1: Find Empty Rooms */}
          {activeTab === "empty-rooms" && (
            <div className="flex flex-col gap-8 sm:gap-10 animate-in fade-in duration-200">
              {/* Filter Panel */}
              <div className="cp">
                <div className="grid gap-4 sm:grid-cols-3">
                  {/* Department Filter */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mut)] mb-2">
                      Department
                    </label>
                    <div className="fl">
                      <Building2 className="i text-[var(--mut)] shrink-0" />
                      <select
                        value={selectedDepartment}
                        onChange={(e) => setSelectedDepartment(e.target.value)}
                        aria-label="Filter by department"
                      >
                        <option value="all">All Departments</option>
                        {allDepartments.map((dept) => {
                          const fullDept = departments.find((d) => d.id === dept);
                          const name = fullDept ? formatDeptName(fullDept) : dept.toUpperCase();
                          return (
                            <option key={dept} value={dept}>
                              {name}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Day Filter */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                        Day
                      </label>
                      {selectedDay === currentToday && (
                        <span className="text-[11px] font-mono font-semibold text-[var(--fg)] bg-[var(--sub)] border border-[var(--bd)] px-1.5 py-0.5 rounded-[6px]">
                          Today
                        </span>
                      )}
                    </div>
                    <div className="fl">
                      <Calendar className="i text-[var(--mut)] shrink-0" />
                      <select
                        value={selectedDay}
                        onChange={(e) => setSelectedDay(e.target.value)}
                        aria-label="Filter by day"
                      >
                        {DAY_ORDER.map((day) => (
                          <option key={day} value={day}>
                            {day} {day === currentToday ? "(Today)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Time Slot Filter */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mut)] mb-2">
                      Time Slot
                    </label>
                    <div className="fl">
                      <Clock className="i text-[var(--mut)] shrink-0" />
                      <select
                        value={selectedTimeIndex}
                        onChange={(e) => setSelectedTimeIndex(e.target.value)}
                        aria-label="Filter by time slot"
                      >
                        {TIME_RANGES.map((t, idx) => (
                          <option key={idx} value={idx.toString()}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Empty Rooms Grid Section */}
              <div>
                {timeToMinutes(startTime) >= timeToMinutes(endTime) ? (
                  <div className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-10 sm:p-14 flex flex-col items-center text-center shadow-xs">
                    <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--bd)] text-amber-500 flex items-center justify-center shrink-0 mb-5 shadow-2xs">
                      <AlertTriangle className="w-8 h-8" strokeWidth={1.6} />
                    </div>
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
                      Invalid Time Range
                    </h3>
                    <p className="text-sm sm:text-base text-[var(--mut)] leading-relaxed max-w-md mt-3">
                      Start time must be strictly earlier than End time.
                    </p>
                  </div>
                ) : emptyRooms.length === 0 ? (
                  <div className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-10 sm:p-14 flex flex-col items-center text-center shadow-xs">
                    <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--bd)] text-[var(--mut)] flex items-center justify-center shrink-0 mb-5 shadow-2xs">
                      <Building className="w-8 h-8 opacity-60" strokeWidth={1.6} />
                    </div>
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
                      No Vacant Rooms Found
                    </h3>
                    <p className="text-sm sm:text-base text-[var(--mut)] leading-relaxed max-w-md mt-3 mb-6">
                      Every classroom in this selection is currently occupied during the{" "}
                      <strong className="text-[var(--fg)]">{TIME_RANGES[Number(selectedTimeIndex)].label}</strong> timeslot.
                    </p>
                    <div className="inline-flex items-center gap-2 text-xs text-[var(--mut)] bg-[var(--sub)] border border-[var(--bd)] px-3.5 py-1.5 rounded-full">
                      <Clock className="w-3.5 h-3.5" />
                      Try choosing another time slot or day from the filters above
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-6 sm:gap-7">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-col gap-1.5">
                        <h2 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
                          Available Rooms
                        </h2>
                        <p className="text-xs sm:text-sm text-[var(--mut)] leading-normal">
                          Click any classroom card to inspect its complete full-day schedule &amp; upcoming sessions.
                        </p>
                      </div>
                      <div className="self-start sm:self-center">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold bg-[var(--card)] border border-[var(--bd)] text-[var(--fg)] shadow-xs">
                          <span className="w-2 h-2 rounded-full bg-[var(--ok)] animate-pulse" />
                          <strong className="text-[var(--fg)]">{emptyRooms.length}</strong> of {allRooms.length} Vacant
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {emptyRooms.map((room) => (
                        <button
                          key={room}
                          type="button"
                          title={`Click to check Room ${room} full schedule`}
                          onClick={() => handleViewRoomSchedule(room)}
                          className="group relative flex items-center justify-between gap-2.5 rounded-[16px] border border-[var(--bd)] bg-[var(--card)] p-3.5 sm:p-4 text-left transition-all hover:border-[var(--fg)] hover:shadow-xs hover:-translate-y-0.5 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-[10px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center shrink-0 text-[var(--mut)] group-hover:text-[var(--fg)] group-hover:bg-[var(--card)] transition-colors">
                              <DoorOpen className="w-4 h-4" />
                            </div>
                            <span className="truncate font-mono font-bold text-xs sm:text-sm tracking-tight text-[var(--fg)]">
                              {room}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--ok)]/10 text-[var(--ok)] border border-[var(--ok)]/25 shrink-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                            Free
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Room Status & Schedule */}
          {activeTab === "room-status" && (
            <div className="animate-in fade-in duration-200">
              <RoomStatusPanel
                classes={classes}
                departments={departments}
                teachers={teachers}
                courseMappings={courseMappings}
                initialRoom={selectedRoomForStatus}
                initialDay={selectedDay}
                onRoomSelect={(room) => {
                  setSelectedRoomForStatus(room);
                  if (typeof window !== "undefined") {
                    const url = new URL(window.location.href);
                    url.searchParams.set("tab", "room-status");
                    url.searchParams.set("room", room);
                    window.history.replaceState({}, "", url.toString());
                  }
                }}
              />
            </div>
          )}

          {/* Guaranteed vertical spacer before guide section */}
          <div className="h-12 sm:h-16" aria-hidden="true" />

          {/* Comprehensive Campus Study Spaces & Facility Guide */}
          <section className="gd border-t border-[var(--bd)] pt-12 sm:pt-16">

            <div className="gh">
              <span className="ey">
                <Building2 className="i" strokeWidth={1.7} />
                Campus facility guide
              </span>
              <h2>
                Finding Vacant Classrooms &amp; Collaborative Study Spaces at DIU
              </h2>
              <p>
                A comprehensive student guide for locating quiet study rooms, group meeting zones, and vacant laboratory sessions across Daffodil Smart City campus buildings.
              </p>
            </div>

            <div className="gcs">
              <div className="gc">
                <span className="ic">
                  <Building className="i" strokeWidth={1.7} />
                </span>
                <h3>Knowledge Tower &amp; Academic Blocks</h3>
                <p>
                  Lectures across CSE, SWE, EEE, and Business departments alternate across Knowledge Tower (KT) and Academic Buildings (AB). Rooms are numbered systematically by block and floor for rapid navigation.
                </p>
              </div>

              <div className="gc">
                <span className="ic">
                  <Clock className="i" strokeWidth={1.7} />
                </span>
                <h3>Real-Time Occupancy Algorithm</h3>
                <p>
                  DIU Sync scans routines across every departmental curriculum simultaneously. If no class is scheduled for a given 1.5-hour slot, the room is confirmed vacant for self-study.
                </p>
              </div>

              <div className="gc">
                <span className="ic">
                  <DoorOpen className="i" strokeWidth={1.7} />
                </span>
                <h3>Campus Etiquette &amp; Lab Rules</h3>
                <p>
                  Students utilizing vacant rooms must maintain quiet study etiquette, preserve whiteboard notes, keep air conditioning controls standard, and leave rooms clean before the next scheduled class commences.
                </p>
              </div>
            </div>

            {/* Key Guidelines */}
            <div className="kg mt-8">
              <h3>Key guidelines for using vacant classrooms</h3>
              <ul>
                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>
                    <b>Verify upcoming slots</b>
                    Always check the room&apos;s next scheduled class session so you are prepared to vacate courteously when faculty arrive.
                  </span>
                </li>

                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>
                    <b>Keep classrooms clean</b>
                    Food and sugary beverages other than water bottles are prohibited inside academic classrooms and computer laboratories.
                  </span>
                </li>

                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>
                    <b>Computer laboratory permissions</b>
                    Specialized computer and network laboratories may require clearance from department lab assistants even during vacant slots.
                  </span>
                </li>

                <li>
                  <Check className="i" strokeWidth={1.7} />
                  <span>
                    <b>Official university events priority</b>
                    Make-up lectures, midterm/final exams, and official university workshops take precedence over individual study sessions.
                  </span>
                </li>
              </ul>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

export default function EmptyRoomsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <EmptyRoomsContent />
    </Suspense>
  );
}
