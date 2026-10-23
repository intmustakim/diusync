"use client";

import { useMemo, useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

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
import { timeToMinutes, formatTime, todayName } from "@/lib/normalize";
import {
  Search,
  MapPin,
  Building,
  Building2,
  AlertTriangle,
  DoorOpen,
  CalendarClock,
  Sparkles,
  ArrowRight,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";

import { PageLoader } from "@/components/PageLoader";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoomStatusPanel, STANDARD_TIME_SLOTS } from "@/components/empty-rooms/RoomStatusPanel";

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
  const router = useRouter();

  const initialTabParam = searchParams.get("tab") === "room-status" ? "room-status" : "empty-rooms";
  const initialRoomParam = searchParams.get("room") || "";
  const initialDayParam = searchParams.get("day") || "";

  const [activeTab, setActiveTab] = useState<string>(initialTabParam);
  const [selectedRoomForStatus, setSelectedRoomForStatus] = useState<string>(initialRoomParam);

  const { config } = useSiteConfig();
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
    <div className="flex min-h-screen flex-col bg-background">
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
        {/* Header Section */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3 border border-primary/20">
            <DoorOpen className="h-3.5 w-3.5" />
            DIU Campus Classroom Navigator
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl text-foreground">
            Empty Rooms & Room Status
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Discover vacant classrooms right now or check the full daily class schedule and real-time status of any specific room.
          </p>
        </div>

        {/* Feature Tabs: Empty Rooms vs Room Status */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <div className="flex justify-center mb-8">
            <TabsList className="grid w-full max-w-md grid-cols-2 p-1.5 h-auto rounded-2xl bg-muted/70 backdrop-blur-sm border border-border/60 shadow-xs">
              <TabsTrigger
                value="empty-rooms"
                className="rounded-xl py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all"
              >
                <DoorOpen className="h-4 w-4" />
                Find Empty Rooms
              </TabsTrigger>
              <TabsTrigger
                value="room-status"
                className="rounded-xl py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm transition-all"
              >
                <CalendarClock className="h-4 w-4" />
                Room Status
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Find Empty Rooms */}
          <TabsContent value="empty-rooms" className="mt-0 focus-visible:outline-none space-y-8">
            <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm backdrop-blur-sm">
              <div className="grid gap-6 sm:grid-cols-3">
                {/* Department Filter */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Department
                  </label>
                  <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                    <SelectTrigger className="h-11 rounded-xl bg-background border-border/80">
                      <SelectValue placeholder="All Departments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      {allDepartments.map((dept) => {
                        const fullDept = departments.find((d) => d.id === dept);
                        const name = fullDept ? formatDeptName(fullDept) : dept.toUpperCase();
                        return (
                          <SelectItem key={dept} value={dept}>
                            {name}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Day Filter */}
                <div>
                  <label className="mb-2 flex items-center justify-between text-sm font-semibold text-foreground">
                    <span>Day</span>
                    {selectedDay === currentToday && (
                      <span className="text-[11px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                        Today
                      </span>
                    )}
                  </label>
                  <Select value={selectedDay} onValueChange={setSelectedDay}>
                    <SelectTrigger className="h-11 rounded-xl bg-background border-border/80">
                      <SelectValue placeholder="Select Day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAY_ORDER.map((day) => (
                        <SelectItem key={day} value={day}>
                          <div className="flex items-center justify-between w-full gap-2">
                            <span>{day}</span>
                            {day === currentToday && (
                              <span className="text-[10px] uppercase font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                Today
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Time Slot Filter */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Time Slot
                  </label>
                  <Select value={selectedTimeIndex} onValueChange={setSelectedTimeIndex}>
                    <SelectTrigger className="h-11 rounded-xl bg-background border-border/80">
                      <SelectValue placeholder="Select Time" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_RANGES.map((t, idx) => (
                        <SelectItem key={idx} value={idx.toString()}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Empty Rooms Grid Section */}
            <div>
              {timeToMinutes(startTime) >= timeToMinutes(endTime) ? (
                <div className="rounded-2xl border border-warning/40 bg-warning/10 p-8 text-center text-warning">
                  <AlertTriangle className="mx-auto h-8 w-8 mb-3" />
                  <p className="font-semibold">Invalid Time Range</p>
                  <p className="text-sm mt-1">Start time must be earlier than End time.</p>
                </div>
              ) : emptyRooms.length === 0 ? (
                <div className="rounded-3xl border border-border bg-card p-10 text-center shadow-xs">
                  <Building className="mx-auto h-10 w-10 text-muted-foreground mb-4 opacity-70" />
                  <h3 className="text-xl font-bold">No Empty Rooms Found</h3>
                  <p className="text-muted-foreground mt-2 text-sm max-w-sm mx-auto">
                    Every classroom in this selection is currently occupied during the{" "}
                    <strong>{TIME_RANGES[Number(selectedTimeIndex)].label}</strong> timeslot.
                  </p>
                </div>
              ) : (
                <div>
                  <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-foreground">Available Rooms</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Click any room to view its complete full-day schedule & upcoming classes.
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 self-start sm:self-center">
                      {emptyRooms.length} of {allRooms.length} Available
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {emptyRooms.map((room, idx) => (
                      <motion.div
                        key={room}
                        title={`Click to check Room ${room} full schedule`}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(idx * 0.015, 0.25) }}
                        onClick={() => handleViewRoomSchedule(room)}
                        className="group relative flex cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-border/60 bg-card p-3 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md hover:bg-card/90"
                      >
                        <div className="flex flex-1 items-center gap-2 overflow-hidden">
                          <MapPin className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary" />
                          <span className="truncate text-sm font-semibold tracking-tight text-foreground/90 group-hover:text-foreground">
                            {room}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="relative flex h-2 w-2 items-center justify-center">
                            <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-emerald-400 opacity-60"></span>
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab 2: Room Status & Schedule */}
          <TabsContent value="room-status" className="mt-0 focus-visible:outline-none">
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
          </TabsContent>
        </Tabs>

        {/* Comprehensive DIU Campus Study Spaces & Facility Guide */}
        <section className="mt-16 pt-10 border-t border-border/60 space-y-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20">
              <Building2 className="h-3.5 w-3.5" />
              <span>Campus Facility Guide</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              Finding Vacant Classrooms & Collaborative Study Spaces at DIU
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              A student resource for locating quiet study rooms, group project meeting zones, and computer laboratory sessions across Daffodil International University campus towers.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Knowledge Tower & Academic Blocks</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Lectures across CSE, SWE, EEE, and Business departments alternate across Knowledge Tower (KT) and Academic Buildings (AB). Rooms are numbered systematically by block and floor for rapid navigation.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Real-Time Occupancy Algorithm</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                DIUSync scans schedules across every departmental curriculum simultaneously. If no class is scheduled for a given 1.5-hour slot, the room is confirmed vacant for self-study.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
              <h3 className="font-bold text-sm text-foreground">Campus Etiquette & Lab Rules</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Students utilizing vacant rooms must maintain quiet study etiquette, preserve whiteboard notes, keep air conditioning controls standard, and leave rooms clean before the next scheduled class commences.
              </p>
            </div>
          </div>
        </section>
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
