"use client";

import { useMemo, useState } from "react";

import { SiteFooter } from "@/components/SiteFooter";
import { useGlobalLiveVersionIds, useAllGlobalClasses, useSiteConfig, useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { DAY_ORDER } from "@/lib/types";
import { timeToMinutes, formatTime, todayName } from "@/lib/normalize";
import { Search, MapPin, Building, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

import { EmptyRoomsSkeleton } from "@/components/skeletons/EmptyRoomsSkeleton";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIME_RANGES = [
  { label: "08:30 AM - 10:00 AM", start: "08:30 AM", end: "10:00 AM" },
  { label: "10:00 AM - 11:30 AM", start: "10:00 AM", end: "11:30 AM" },
  { label: "11:30 AM - 01:00 PM", start: "11:30 AM", end: "01:00 PM" },
  { label: "01:00 PM - 02:30 PM", start: "01:00 PM", end: "02:30 PM" },
  { label: "02:30 PM - 04:00 PM", start: "02:30 PM", end: "04:00 PM" },
  { label: "04:00 PM - 05:30 PM", start: "04:00 PM", end: "05:30 PM" },
  { label: "05:30 PM - 07:00 PM", start: "05:30 PM", end: "07:00 PM" },
];

export default function EmptyRoomsPage() {
  const { config } = useSiteConfig();
  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes, loading: classesLoading } = useAllGlobalClasses(versionIds);
  const { departments } = useDepartments();

  const [selectedDay, setSelectedDay] = useState<string>(todayName());
  const [selectedTimeIndex, setSelectedTimeIndex] = useState<string>("0");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  const startTime = TIME_RANGES[Number(selectedTimeIndex)].start;
  const endTime = TIME_RANGES[Number(selectedTimeIndex)].end;

  const { allRooms, emptyRooms, allDepartments, loading } = useMemo(() => {
    if (versionLoading || classesLoading) return { allRooms: [], emptyRooms: [], allDepartments: [], loading: true };
    
    const uniqueDepts = new Set<string>();
    const roomDepts = new Map<string, Set<string>>();

    classes.forEach(c => {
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
      .filter(r => selectedDepartment === "all" || roomDepts.get(r)!.has(selectedDepartment))
      .sort();
    
    // Calculate occupied rooms
    const qStart = timeToMinutes(startTime);
    const qEnd = timeToMinutes(endTime);
    
    const occupied = new Set<string>();
    classes.forEach(c => {
      if (c.day !== selectedDay || !c.room || !c.startTime || !c.endTime) return;
      
      const cStart = timeToMinutes(c.startTime);
      const cEnd = timeToMinutes(c.endTime);
      
      // Overlap condition
      if (Math.max(qStart, cStart) < Math.min(qEnd, cEnd)) {
        occupied.add(c.room);
      }
    });

    const empty = all.filter(r => !occupied.has(r));
    return { allRooms: all, emptyRooms: empty, allDepartments: depts, loading: false };
  }, [classes, versionLoading, classesLoading, selectedDay, startTime, endTime, selectedDepartment]);

  const isLoading = useMinLoadingTime(loading || versionLoading || classesLoading);

  if (isLoading) {
    return <EmptyRoomsSkeleton />;
  }

  return (
    <div className="flex min-h-screen flex-col">


      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
            Find Empty Rooms
          </h1>
          <p className="mt-3 text-muted-foreground">
            Instantly discover available classrooms for a specific time.
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold">Department</label>
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger>
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {allDepartments.map(dept => {
                    const fullDept = departments.find(d => d.id === dept);
                    const name = fullDept ? formatDeptName(fullDept) : dept.toUpperCase();
                    return (
                      <SelectItem key={dept} value={dept}>{name}</SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold">Day</label>
              <Select value={selectedDay} onValueChange={setSelectedDay}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Day" />
                </SelectTrigger>
                <SelectContent>
                  {DAY_ORDER.map(day => (
                    <SelectItem key={day} value={day}>{day}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold">Time Slot</label>
              <Select value={selectedTimeIndex} onValueChange={setSelectedTimeIndex}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Time" />
                </SelectTrigger>
                <SelectContent>
                  {TIME_RANGES.map((t, idx) => (
                    <SelectItem key={idx} value={idx.toString()}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-10">
          {timeToMinutes(startTime) >= timeToMinutes(endTime) ? (
            <div className="rounded-2xl border border-warning/40 bg-warning/10 p-8 text-center text-warning">
              <AlertTriangle className="mx-auto h-8 w-8 mb-3" />
              <p className="font-semibold">Invalid Time Range</p>
              <p className="text-sm mt-1">Start time must be earlier than End time.</p>
            </div>
          ) : emptyRooms.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center">
              <Building className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
              <h3 className="text-xl font-bold">No Empty Rooms Found</h3>
              <p className="text-muted-foreground mt-2 text-sm">
                Every room is currently occupied during this timeslot.
              </p>
            </div>
          ) : (
            <div>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold">Available Rooms</h2>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  {emptyRooms.length} of {allRooms.length} Empty
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {emptyRooms.map((room, idx) => (
                  <motion.div
                    key={room}
                    title={room}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                    className="group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-border/50 bg-card p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div className="flex flex-1 items-center gap-2.5 overflow-hidden">
                      <MapPin className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary" />
                      <span className="truncate text-sm font-medium tracking-tight text-foreground/90 group-hover:text-foreground">
                        {room}
                      </span>
                    </div>
                    <div className="flex h-2 w-2 shrink-0 items-center justify-center">
                      <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-emerald-400 opacity-60"></span>
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
