"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  MapPin,
  Building,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  BookOpen,
  User,
  GraduationCap,
  Layers,
  Share2,
  Check,
  X,
  DoorOpen,
  CalendarClock,
  ArrowRight
} from "lucide-react";

import { DAY_ORDER, type DayName, type ClassEntry } from "@/lib/types";
import { timeToMinutes, formatTime, todayName, normalizeDay } from "@/lib/normalize";
import { formatDeptName } from "@/lib/departments";
import type { Department } from "@/lib/departments";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const STANDARD_TIME_SLOTS = [
  { id: "slot-1", label: "08:30 AM - 10:00 AM", start: "08:30 AM", end: "10:00 AM" },
  { id: "slot-2", label: "10:00 AM - 11:30 AM", start: "10:00 AM", end: "11:30 AM" },
  { id: "slot-3", label: "11:30 AM - 01:00 PM", start: "11:30 AM", end: "01:00 PM" },
  { id: "slot-4", label: "01:00 PM - 02:30 PM", start: "01:00 PM", end: "02:30 PM" },
  { id: "slot-5", label: "02:30 PM - 04:00 PM", start: "02:30 PM", end: "04:00 PM" },
  { id: "slot-6", label: "04:00 PM - 05:30 PM", start: "04:00 PM", end: "05:30 PM" },
  { id: "slot-7", label: "05:30 PM - 07:00 PM", start: "05:30 PM", end: "07:00 PM" },
];

interface RoomStatusPanelProps {
  classes: ClassEntry[];
  departments: Department[];
  teachers: any[];
  courseMappings: Record<string, string>;
  initialRoom?: string;
  initialDay?: string;
  onRoomSelect?: (room: string) => void;
}

export function RoomStatusPanel({
  classes,
  departments,
  teachers,
  courseMappings,
  initialRoom = "",
  initialDay,
  onRoomSelect,
}: RoomStatusPanelProps) {
  const currentToday = todayName();
  const [selectedDay, setSelectedDay] = useState<string>(initialDay || currentToday);
  const [selectedRoom, setSelectedRoom] = useState<string>(initialRoom);
  const [searchQuery, setSearchQuery] = useState<string>(initialRoom);
  const [copiedLink, setCopiedLink] = useState(false);

  // Synchronize when initial props change
  useEffect(() => {
    if (initialRoom && initialRoom !== selectedRoom) {
      setSelectedRoom(initialRoom);
      setSearchQuery(initialRoom);
    }
  }, [initialRoom]);

  useEffect(() => {
    if (initialDay && initialDay !== selectedDay) {
      setSelectedDay(initialDay);
    }
  }, [initialDay]);

  // Extract all distinct rooms from classes
  const allRooms = useMemo(() => {
    const roomCountMap = new Map<string, number>();
    classes.forEach((c) => {
      const r = (c.room || "").trim();
      if (
        r &&
        r.toLowerCase() !== "tba" &&
        r.toLowerCase() !== "online" &&
        r.toLowerCase() !== "room" &&
        r.toLowerCase() !== "null" &&
        r.toLowerCase() !== "undefined"
      ) {
        roomCountMap.set(r, (roomCountMap.get(r) || 0) + 1);
      }
    });

    return Array.from(roomCountMap.keys()).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );
  }, [classes]);

  // Filtered room suggestions based on search query
  const roomSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const cleanQ = q.replace(/[^a-z0-9]/g, "");

    return allRooms
      .filter((r) => {
        const cleanR = r.toLowerCase().replace(/[^a-z0-9]/g, "");
        return cleanR.includes(cleanQ) || r.toLowerCase().includes(q);
      })
      .slice(0, 10);
  }, [allRooms, searchQuery]);

  // Check if search query matches an exact room
  const handleSelectRoom = (roomName: string) => {
    setSelectedRoom(roomName);
    setSearchQuery(roomName);
    onRoomSelect?.(roomName);
  };

  // Build quick map for teachers by initial
  const teacherMap = useMemo(() => {
    const map = new Map<string, any>();
    teachers.forEach((t) => {
      const init = (t.initial || "").toUpperCase().trim();
      if (init) map.set(init, t);
    });
    return map;
  }, [teachers]);

  // Build department lookup map
  const deptMap = useMemo(() => {
    const map = new Map<string, Department>();
    departments.forEach((d) => {
      if (d.id) map.set(d.id.toLowerCase(), d);
    });
    return map;
  }, [departments]);

  // All classes in the selected room on the selected day
  const roomClasses = useMemo(() => {
    if (!selectedRoom) return [];
    const cleanRoom = selectedRoom.toLowerCase().trim();
    const cleanDay = normalizeDay(selectedDay);

    return classes
      .filter((c) => {
        if (!c.room) return false;
        const matchesRoom = c.room.toLowerCase().trim() === cleanRoom;
        const matchesDay = normalizeDay(c.day) === cleanDay;
        return matchesRoom && matchesDay;
      })
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [classes, selectedRoom, selectedDay]);

  // Full day timeline: map each standard slot + detect occupancy
  const timelineSlots = useMemo(() => {
    if (!selectedRoom) return [];

    return STANDARD_TIME_SLOTS.map((slot) => {
      const qStart = timeToMinutes(slot.start);
      const qEnd = timeToMinutes(slot.end);

      // Find all classes overlapping this time slot
      const overlapping = roomClasses.filter((c) => {
        if (!c.startTime || !c.endTime) return false;
        const cStart = timeToMinutes(c.startTime);
        const cEnd = timeToMinutes(c.endTime);
        return Math.max(qStart, cStart) < Math.min(qEnd, cEnd);
      });

      return {
        slot,
        isFree: overlapping.length === 0,
        classes: overlapping,
      };
    });
  }, [roomClasses, selectedRoom]);

  // Live real-time status calculation (if today)
  const liveStatus = useMemo(() => {
    if (selectedDay !== currentToday || !selectedRoom) return null;

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const campusStart = timeToMinutes("08:30 AM");
    const campusEnd = timeToMinutes("07:00 PM");

    if (currentMinutes < campusStart) {
      return {
        state: "closed",
        message: "Campus not open yet. Classes start at 08:30 AM.",
      };
    }
    if (currentMinutes >= campusEnd) {
      return {
        state: "closed",
        message: "Campus class hours ended for today.",
      };
    }

    // Check if any class is active right now
    const activeClass = roomClasses.find((c) => {
      if (!c.startTime || !c.endTime) return false;
      const s = timeToMinutes(c.startTime);
      const e = timeToMinutes(c.endTime);
      return currentMinutes >= s && currentMinutes < e;
    });

    if (activeClass) {
      return {
        state: "occupied",
        class: activeClass,
        message: `Currently occupied until ${activeClass.endTime || "end of class"}`,
      };
    }

    // Otherwise it's free right now! Find next class if any
    const nextClass = roomClasses.find((c) => {
      if (!c.startTime) return false;
      return timeToMinutes(c.startTime) > currentMinutes;
    });

    return {
      state: "free",
      nextClass,
      message: nextClass
        ? `Room is free right now! Next class at ${nextClass.startTime}`
        : "Room is free right now for the rest of the day!",
    };
  }, [selectedDay, currentToday, selectedRoom, roomClasses]);

  // Copy shareable link
  const handleCopyLink = () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "room-status");
    if (selectedRoom) url.searchParams.set("room", selectedRoom);
    if (selectedDay) url.searchParams.set("day", selectedDay);
    navigator.clipboard.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Statistics for this room
  const totalClassesCount = roomClasses.length;
  const freeSlotsCount = timelineSlots.filter((t) => t.isFree).length;
  const occupiedSlotsCount = timelineSlots.length - freeSlotsCount;

  return (
    <div className="space-y-8">
      {/* Search & Control Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm backdrop-blur-sm">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Day Selection */}
          <div className="md:col-span-4">
            <label className="mb-2 flex items-center justify-between text-sm font-semibold text-foreground">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-primary" />
                Select Day
              </span>
              {selectedDay === currentToday && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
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
                  <SelectItem key={day} value={day} className="cursor-pointer">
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

          {/* Room Search Input */}
          <div className="md:col-span-8">
            <label className="mb-2 flex items-center justify-between text-sm font-semibold text-foreground">
              <span className="flex items-center gap-1.5">
                <DoorOpen className="h-4 w-4 text-primary" />
                Search Room Number
              </span>
              <span className="text-xs text-muted-foreground font-normal">
                e.g. 106, KT-106, 602, AB4-302
              </span>
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = searchQuery.trim().toLowerCase();
                if (!q) return;
                const cleanQ = q.replace(/[^a-z0-9]/g, "");
                const exact = allRooms.find((r) => r.toLowerCase().trim() === q);
                if (exact) {
                  handleSelectRoom(exact);
                  return;
                }
                const match = allRooms.find((r) => {
                  const cleanR = r.toLowerCase().replace(/[^a-z0-9]/g, "");
                  return cleanR === cleanQ || cleanR.includes(cleanQ) || r.toLowerCase().includes(q);
                });
                if (match) {
                  handleSelectRoom(match);
                }
              }}
              className="relative flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Type room number (e.g. 106, KT-201, 304)..."
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    // If exact match found in allRooms, activate it immediately
                    const exact = allRooms.find(
                      (r) => r.toLowerCase().trim() === val.toLowerCase().trim()
                    );
                    if (exact) {
                      setSelectedRoom(exact);
                      onRoomSelect?.(exact);
                    }
                  }}
                  className="h-11 w-full rounded-xl border border-border/80 bg-background pl-10 pr-10 text-sm font-medium placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedRoom("");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    title="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button type="submit" className="h-11 rounded-xl px-5 font-semibold shrink-0">
                Search
              </Button>
            </form>
          </div>
        </div>

        {/* Room suggestions dropdown / autocomplete chips when typing */}
        {searchQuery && roomSuggestions.length > 0 && selectedRoom !== searchQuery && (
          <div className="mt-4 pt-3 border-t border-border/50">
            <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
              <span>Matching Classrooms:</span>
              <span className="text-[11px] text-muted-foreground/70">
                (Click to view schedule)
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {roomSuggestions.map((room) => (
                <Button
                  key={room}
                  type="button"
                  size="sm"
                  variant={selectedRoom === room ? "default" : "outline"}
                  onClick={() => handleSelectRoom(room)}
                  className={`rounded-lg text-xs font-semibold h-8 transition-all ${
                    selectedRoom === room
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-background/80 hover:bg-primary/10 hover:border-primary/50"
                  }`}
                >
                  <MapPin className="h-3 w-3 mr-1 opacity-70" />
                  {room}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Results Section */}
      {selectedRoom ? (
        <div className="space-y-6">
          {/* Room Summary Header & Real-time Status Card */}
          <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-muted/20 p-6 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/60">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-inner">
                  <MapPin className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                      Room {selectedRoom}
                    </h2>
                    <Badge variant="outline" className="text-xs font-semibold bg-background">
                      {selectedDay}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Daily Schedule & Real-time Classroom Occupancy
                  </p>
                </div>
              </div>

              {/* Share / Copy Link Button */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyLink}
                  className="rounded-xl gap-1.5 text-xs h-9 bg-background hover:bg-muted"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-emerald-500 font-semibold">Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Share Room</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 mt-5">
              <div className="rounded-2xl border border-border/60 bg-background/60 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground block">
                  Total Classes
                </span>
                <span className="text-lg sm:text-xl font-bold text-foreground mt-0.5 block">
                  {totalClassesCount} {totalClassesCount === 1 ? "Class" : "Classes"}
                </span>
              </div>

              <div className="rounded-2xl border border-border/60 bg-background/60 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground block">
                  Available Slots
                </span>
                <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {freeSlotsCount} Free {freeSlotsCount === 1 ? "Slot" : "Slots"}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-border/60 bg-background/60 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground block">
                  Occupancy Rate
                </span>
                <span className="text-lg sm:text-xl font-bold text-foreground mt-0.5 block">
                  {timelineSlots.length > 0
                    ? `${Math.round((occupiedSlotsCount / timelineSlots.length) * 100)}%`
                    : "0%"}
                </span>
              </div>
            </div>

            {/* Real-time Current Status (If Viewing Today) */}
            {liveStatus && (
              <div className="mt-5 pt-5 border-t border-border/60">
                <div
                  className={`rounded-2xl p-4 flex items-center justify-between gap-3 border ${
                    liveStatus.state === "occupied"
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                      : liveStatus.state === "free"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                      : "bg-muted/60 border-border text-muted-foreground"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-3 w-3">
                      {liveStatus.state !== "closed" && (
                        <span
                          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                            liveStatus.state === "occupied"
                              ? "bg-rose-400"
                              : "bg-emerald-400"
                          }`}
                        />
                      )}
                      <span
                        className={`relative inline-flex rounded-full h-3 w-3 ${
                          liveStatus.state === "occupied"
                            ? "bg-rose-500"
                            : liveStatus.state === "free"
                            ? "bg-emerald-500"
                            : "bg-muted-foreground"
                        }`}
                      />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider">
                        {liveStatus.state === "occupied"
                          ? "Room is Currently Occupied"
                          : liveStatus.state === "free"
                          ? "Room is Currently Free Right Now"
                          : "Campus Off Hours"}
                      </p>
                      <p className="text-xs font-medium opacity-90 mt-0.5">
                        {liveStatus.message}
                      </p>
                    </div>
                  </div>

                  {liveStatus.state === "occupied" && liveStatus.class && (
                    <Badge variant="outline" className="hidden sm:inline-flex bg-background/80 text-[11px]">
                      {liveStatus.class.courseCode || "Class in Session"}
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Timeline of the Day */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Full Day Schedule ({selectedDay})
              </h3>
              <span className="text-xs font-medium text-muted-foreground">
                08:30 AM – 07:00 PM
              </span>
            </div>

            {totalClassesCount === 0 ? (
              /* Completely Free All Day */
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-8 sm:p-10 text-center"
              >
                <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-4">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h4 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  Room is Free All Day!
                </h4>
                <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                  No classes are scheduled in <strong>Room {selectedRoom}</strong> on{" "}
                  <strong>{selectedDay}</strong>. The room is available for self-study, club meetings, or group sessions.
                </p>
              </motion.div>
            ) : (
              /* Slots Cards List */
              <div className="space-y-3.5">
                {timelineSlots.map(({ slot, isFree, classes: slotClasses }, index) => {
                  return (
                    <motion.div
                      key={slot.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.04 }}
                      className={`relative overflow-hidden rounded-2xl border transition-all ${
                        isFree
                          ? "border-emerald-500/30 bg-emerald-500/[0.03] hover:border-emerald-500/50 hover:bg-emerald-500/[0.06]"
                          : "border-border/80 bg-card hover:border-primary/40 hover:shadow-xs"
                      }`}
                    >
                      <div className="p-4 sm:p-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {/* Time Header */}
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isFree
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              }`}
                            >
                              <Clock className="h-4 w-4" />
                            </div>
                            <div>
                              <span className="text-sm font-bold text-foreground block">
                                {slot.label}
                              </span>
                              <span className="text-xs text-muted-foreground font-medium">
                                Slot {index + 1}
                              </span>
                            </div>
                          </div>

                          {/* Status Pill */}
                          <div>
                            {isFree ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20 shadow-xs">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Room is free to use
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold border border-rose-500/20 shadow-xs">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Occupied ({slotClasses.length} {slotClasses.length === 1 ? "Class" : "Classes"})
                              </span>
                            )}
                          </div>
                        </div>

                        {/* If Occupied: Show detailed class info */}
                        {!isFree && slotClasses.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-border/60 space-y-4">
                            {slotClasses.map((item, idx) => {
                              const teacherInitial = (
                                item.teacherInitials ||
                                item.facultyCode ||
                                item.teacher ||
                                ""
                              ).toUpperCase().trim();
                              const teacherInfo = teacherMap.get(teacherInitial);
                              const teacherFullName =
                                teacherInfo?.name ||
                                (item.teacher && item.teacher !== teacherInitial
                                  ? item.teacher
                                  : null);
                              const fullCourseName =
                                item.courseName ||
                                (item.courseCode ? courseMappings[item.courseCode] : null) ||
                                "Course";

                              const deptObj = item.department
                                ? deptMap.get(item.department.toLowerCase())
                                : null;
                              const deptDisplayName = deptObj
                                ? formatDeptName(deptObj)
                                : item.department?.toUpperCase() || "General";

                              return (
                                <div
                                  key={item.id || idx}
                                  className="rounded-xl border border-border/50 bg-background/60 p-4 transition-all"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    {/* Course details */}
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <Badge
                                          variant="secondary"
                                          className="text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20"
                                        >
                                          {item.courseCode || "Class"}
                                        </Badge>
                                        <Badge variant="outline" className="text-xs font-semibold">
                                          {deptDisplayName}
                                        </Badge>
                                        {item.startTime && item.endTime && (
                                          <span className="text-xs text-muted-foreground font-mono">
                                            ({item.startTime} - {item.endTime})
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="text-base font-bold text-foreground">
                                        {fullCourseName}
                                      </h4>
                                    </div>

                                    {/* Batch & Section Badge */}
                                    <div className="flex items-center gap-2 self-start">
                                      <Badge
                                        variant="outline"
                                        className="text-xs font-semibold bg-muted/40"
                                      >
                                        Batch {item.batch}
                                      </Badge>
                                      <Badge
                                        variant="outline"
                                        className="text-xs font-semibold bg-muted/40"
                                      >
                                        Sec {item.section}
                                        {item.labSection ? ` (${item.labSection})` : ""}
                                      </Badge>
                                    </div>
                                  </div>

                                  {/* Faculty info */}
                                  <div className="mt-3.5 pt-3 border-t border-border/40 flex items-center justify-between gap-2 flex-wrap text-xs text-muted-foreground">
                                    <div className="flex items-center gap-2">
                                      <GraduationCap className="h-4 w-4 text-primary shrink-0" />
                                      <span className="font-medium text-foreground">
                                        Faculty:
                                      </span>
                                      {teacherInitial ? (
                                        <Link
                                          href={`/teacher/${teacherInitial}`}
                                          className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                          <span>{teacherInitial}</span>
                                          {teacherFullName && (
                                            <span className="text-muted-foreground font-normal">
                                              ({teacherFullName})
                                            </span>
                                          )}
                                        </Link>
                                      ) : (
                                        <span>TBA</span>
                                      )}
                                      {teacherInfo?.designation && (
                                        <span className="text-muted-foreground/70 hidden md:inline">
                                          • {teacherInfo.designation}
                                        </span>
                                      )}
                                    </div>

                                    {teacherInitial && (
                                      <Link
                                        href={`/teacher/${teacherInitial}`}
                                        className="text-[11px] font-semibold text-primary/80 hover:text-primary flex items-center gap-1 hover:underline"
                                      >
                                        Teacher Routine
                                        <ArrowRight className="h-3 w-3" />
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* If Free: Clean friendly helper message */}
                        {isFree && (
                          <div className="mt-2 text-xs text-muted-foreground flex items-center gap-2">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500/70" />
                            <span>
                              No class scheduled. Perfect for quiet study, group discussions, or waiting for next class.
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
