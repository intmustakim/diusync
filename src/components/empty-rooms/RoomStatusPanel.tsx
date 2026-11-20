"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  Check,
  X,
  DoorOpen,
  Share2,
  GraduationCap,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import { DAY_ORDER, type ClassEntry } from "@/lib/types";
import { timeToMinutes, todayName, normalizeDay } from "@/lib/normalize";
import { formatDeptName } from "@/lib/departments";
import type { Department } from "@/lib/departments";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";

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
  }, [initialRoom, selectedRoom]);

  useEffect(() => {
    if (initialDay && initialDay !== selectedDay) {
      setSelectedDay(initialDay);
    }
  }, [initialDay, selectedDay]);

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
      .slice(0, 12);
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
        message: "Campus off-hours. Morning classes begin at 08:30 AM.",
      };
    }
    if (currentMinutes >= campusEnd) {
      return {
        state: "closed",
        message: "Campus class sessions ended for today.",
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
        ? `Room is free right now! Next scheduled session starts at ${nextClass.startTime}`
        : "Room is free right now for the rest of today!",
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
    <div className="flex flex-col gap-8 sm:gap-10 w-full">
      {/* Search & Control Card */}
      <div className="cp">
        <div className="grid gap-4 md:grid-cols-12 items-end">
          {/* Day Selection */}
          <div className="md:col-span-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Select Day
              </label>
              {selectedDay === currentToday && (
                <span className="text-[11px] font-mono font-semibold text-[var(--fg)] bg-[var(--sub)] border border-[var(--bd)] px-1.5 py-0.5 rounded-[6px]">
                  Today
                </span>
              )}
            </div>
            <SearchableDropdown
              value={selectedDay}
              onChange={setSelectedDay}
              options={DAY_ORDER.map((day) => ({
                value: day,
                label: `${day} ${day === currentToday ? "(Today)" : ""}`.trim(),
              }))}
              icon={<Calendar className="w-4 h-4 text-[var(--mut)]" />}
              placeholder="Select Day"
              searchPlaceholder="Search days..."
              triggerClassName="h-[48px] rounded-[12px] bg-[var(--fld)] border-[var(--fbd)] font-normal text-[14px]"
            />
          </div>

          {/* Room Search Form */}
          <div className="md:col-span-8">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)] flex items-center gap-1.5">
                <DoorOpen className="w-3.5 h-3.5" />
                Search Room Number
              </label>
              <span className="text-[11px] text-[var(--mut)] font-mono">
                e.g. 106, KT-106, AB4-302
              </span>
            </div>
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
              className="flex items-center gap-2"
            >
              <div className="fl flex-1">
                <Search className="i text-[var(--mut)] shrink-0" />
                <input
                  type="text"
                  placeholder="Type room number (e.g. 106, KT-201, 304)..."
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    const exact = allRooms.find(
                      (r) => r.toLowerCase().trim() === val.toLowerCase().trim()
                    );
                    if (exact) {
                      setSelectedRoom(exact);
                      onRoomSelect?.(exact);
                    }
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedRoom("");
                    }}
                    className="text-[var(--mut)] hover:text-[var(--fg)] p-1 rounded"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button type="submit" className="btn p h-[48px] px-6 text-sm shrink-0">
                Search
              </button>
            </form>
          </div>
        </div>

        {/* Room suggestions autocomplete chips */}
        {searchQuery && roomSuggestions.length > 0 && selectedRoom !== searchQuery && (
          <div className="mt-4 pt-4 border-t border-[var(--bd)]">
            <p className="text-xs font-semibold text-[var(--mut)] mb-2.5">
              Matching Classrooms ({roomSuggestions.length}):
            </p>
            <div className="flex flex-wrap gap-2">
              {roomSuggestions.map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => handleSelectRoom(room)}
                  className={`chip font-mono text-xs cursor-pointer ${
                    selectedRoom === room
                      ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                      : "hover:border-[var(--fg)]"
                  }`}
                >
                  <MapPin className="w-3 h-3 opacity-60 inline-block mr-1" />
                  {room}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Results Section */}
      {selectedRoom ? (
        <div className="flex flex-col gap-8 sm:gap-10 w-full">
          {/* Room Summary Header & Real-time Status Card */}
          <div className="rounded-[20px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--bd)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)] text-[var(--fg)] flex items-center justify-center shrink-0">
                  <DoorOpen className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
                      Room {selectedRoom}
                    </h2>
                    <span className="text-xs font-mono font-semibold text-[var(--fg)] bg-[var(--sub)] border border-[var(--bd)] px-2.5 py-0.5 rounded-[8px]">
                      {selectedDay}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--mut)] mt-1">
                    Full Daily Class Schedule &amp; Real-time Classroom Occupancy
                  </p>
                </div>
              </div>

              {/* Share / Copy Link Button */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn text-xs h-9 px-4 gap-1.5"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-[var(--ok)]" />
                      <span className="text-[var(--ok)] font-semibold">Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[var(--mut)]" />
                      <span>Share Room</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Stats Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 mt-5">
              <div className="rounded-[16px] border border-[var(--bd)] bg-[var(--sub)] p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)] block">
                  Total Classes
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-[var(--fg)] tabular-nums mt-1 block">
                  {totalClassesCount} {totalClassesCount === 1 ? "Class" : "Classes"}
                </span>
              </div>

              <div className="rounded-[16px] border border-[var(--bd)] bg-[var(--sub)] p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)] block">
                  Available Slots
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-[var(--fg)] tabular-nums mt-1 block flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--ok)] inline-block" />
                  {freeSlotsCount} Free {freeSlotsCount === 1 ? "Slot" : "Slots"}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-[16px] border border-[var(--bd)] bg-[var(--sub)] p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)] block">
                  Occupancy Rate
                </span>
                <span className="text-xl sm:text-2xl font-mono font-bold text-[var(--fg)] tabular-nums mt-1 block">
                  {timelineSlots.length > 0
                    ? `${Math.round((occupiedSlotsCount / timelineSlots.length) * 100)}%`
                    : "0%"}
                </span>
              </div>
            </div>

            {/* Real-time Current Status Banner (If Viewing Today) */}
            {liveStatus && (
              <div className="mt-5 pt-5 border-t border-[var(--bd)]">
                <div
                  className={`rounded-[14px] p-4 flex items-center justify-between gap-3 border ${
                    liveStatus.state === "occupied"
                      ? "bg-rose-500/5 border-rose-500/20"
                      : liveStatus.state === "free"
                      ? "bg-[var(--ok)]/5 border-[var(--ok)]/20"
                      : "bg-[var(--sub)] border-[var(--bd)]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-3 w-3">
                      {liveStatus.state === "free" && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ok)] opacity-75" />
                      )}
                      <span
                        className={`inline-flex rounded-full h-3 w-3 ${
                          liveStatus.state === "occupied"
                            ? "bg-rose-500"
                            : liveStatus.state === "free"
                            ? "bg-[var(--ok)]"
                            : "bg-[var(--mut)]"
                        }`}
                      />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[var(--fg)]">
                        {liveStatus.state === "occupied"
                          ? "Room is Currently Occupied"
                          : liveStatus.state === "free"
                          ? "Room is Free Right Now"
                          : "Campus Off Hours"}
                      </p>
                      <p className="text-xs text-[var(--mut)] mt-0.5">
                        {liveStatus.message}
                      </p>
                    </div>
                  </div>

                  {liveStatus.state === "occupied" && liveStatus.class && (
                    <span className="hidden sm:inline-flex rounded-[8px] border border-[var(--bd)] bg-[var(--card)] px-3 py-1 text-xs font-mono font-bold text-[var(--fg)] shadow-xs">
                      {liveStatus.class.courseCode || "Class in Session"}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Timeline of the Day */}
          <div className="flex flex-col gap-5 sm:gap-6 w-full">
            <div className="flex items-center justify-between">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg sm:text-xl font-bold tracking-tight text-[var(--fg)] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[var(--mut)]" />
                Full Day Timeline ({selectedDay})
              </h3>
              <span className="text-xs font-mono font-semibold text-[var(--mut)] tabular-nums bg-[var(--sub)] border border-[var(--bd)] px-2.5 py-1 rounded-[8px]">
                08:30 AM – 07:00 PM
              </span>
            </div>

            {totalClassesCount === 0 ? (
              /* Completely Free All Day */
              <div className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-10 sm:p-14 flex flex-col items-center text-center shadow-xs">
                <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--bd)] text-[var(--fg)] flex items-center justify-center shrink-0 mb-5 shadow-2xs">
                  <Sparkles className="w-8 h-8" strokeWidth={1.6} />
                </div>
                <h4 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)]">
                  Room is Free All Day!
                </h4>
                <p className="text-sm sm:text-base text-[var(--mut)] leading-relaxed max-w-md mt-3 mb-6">
                  No classes are scheduled in <strong className="text-[var(--fg)]">Room {selectedRoom}</strong> on{" "}
                  <strong className="text-[var(--fg)]">{selectedDay}</strong>. The room is fully available for self-study, research, or group discussions.
                </p>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ok)] bg-[var(--ok)]/10 border border-[var(--ok)]/25 px-4 py-1.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-[var(--ok)] animate-pulse" />
                  All 7 time slots are vacant today
                </div>
              </div>
            ) : (
              /* Slots Cards List */
              <div className="flex flex-col gap-3.5">
                {timelineSlots.map(({ slot, isFree, classes: slotClasses }, index) => {
                  return (
                    <div
                      key={slot.id}
                      className="rounded-[16px] border border-[var(--bd)] bg-[var(--card)] p-4 sm:p-5 transition-all hover:border-[var(--mut)]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Time Header */}
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-[10px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center shrink-0 text-[var(--mut)]">
                            <Clock className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-sm sm:text-base font-mono font-bold text-[var(--fg)] block tabular-nums">
                              {slot.label}
                            </span>
                            <span className="text-xs text-[var(--mut)] font-medium">
                              Slot {index + 1}
                            </span>
                          </div>
                        </div>

                        {/* Status Pill */}
                        <div>
                          {isFree ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--ok)]/10 border border-[var(--ok)]/25 text-[var(--ok)] text-xs font-semibold">
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ok)]" />
                              Vacant Slot
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sub)] border border-[var(--bd)] text-[var(--mut)] text-xs font-medium">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              Occupied ({slotClasses.length} {slotClasses.length === 1 ? "Class" : "Classes"})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* If Occupied: Show detailed class info */}
                      {!isFree && slotClasses.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-[var(--bd)] space-y-3">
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
                                className="rounded-[14px] border border-[var(--bd)] bg-[var(--sub)] p-4 transition-all"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                  {/* Course details */}
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-xs font-mono font-bold bg-[var(--card)] border border-[var(--bd)] text-[var(--fg)]">
                                        {item.courseCode || "Class"}
                                      </span>
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-xs font-medium bg-[var(--card)] border border-[var(--bd)] text-[var(--mut)]">
                                        {deptDisplayName}
                                      </span>
                                      {item.startTime && item.endTime && (
                                        <span className="text-xs text-[var(--mut)] font-mono tabular-nums">
                                          ({item.startTime} - {item.endTime})
                                        </span>
                                      )}
                                    </div>
                                    <h4 className="text-sm font-bold text-[var(--fg)]">
                                      {fullCourseName}
                                    </h4>
                                  </div>

                                  {/* Batch & Section Badge */}
                                  <div className="flex items-center gap-2 self-start">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-mono text-[var(--fg)] bg-[var(--card)] border border-[var(--bd)]">
                                      Batch {item.batch}
                                    </span>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-mono text-[var(--fg)] bg-[var(--card)] border border-[var(--bd)]">
                                      Sec {item.section}
                                      {item.labSection ? ` (${item.labSection})` : ""}
                                    </span>
                                  </div>
                                </div>

                                {/* Faculty info */}
                                <div className="mt-3 pt-3 border-t border-[var(--bd)] flex items-center justify-between gap-2 flex-wrap text-xs text-[var(--mut)]">
                                  <div className="flex items-center gap-2">
                                    <GraduationCap className="w-4 h-4 text-[var(--mut)] shrink-0" />
                                    <span className="font-semibold text-[var(--fg)]">
                                      Faculty:
                                    </span>
                                    {teacherInitial ? (
                                      <Link
                                        href={`/teacher/${teacherInitial}`}
                                        className="font-semibold text-[var(--fg)] hover:underline inline-flex items-center gap-1"
                                      >
                                        <span>{teacherInitial}</span>
                                        {teacherFullName && (
                                          <span className="text-[var(--mut)] font-normal">
                                            ({teacherFullName})
                                          </span>
                                        )}
                                      </Link>
                                    ) : (
                                      <span>TBA</span>
                                    )}
                                    {teacherInfo?.designation && (
                                      <span className="text-[var(--mut)] hidden md:inline">
                                        • {teacherInfo.designation}
                                      </span>
                                    )}
                                  </div>

                                  {teacherInitial && (
                                    <Link
                                      href={`/teacher/${teacherInitial}`}
                                      className="font-semibold text-[var(--fg)] hover:underline inline-flex items-center gap-1"
                                    >
                                      Teacher Routine
                                      <ArrowRight className="w-3.5 h-3.5" />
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
                        <div className="mt-2.5 text-xs text-[var(--mut)] flex items-center gap-2">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
                          <span>
                            Vacant slot. Available for quiet study or group discussions.
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Empty Prompt State when no room is selected yet */
        <div className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-8 sm:p-14 flex flex-col items-center text-center shadow-xs">
          {/* Centered Icon Container */}
          <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--bd)] text-[var(--fg)] flex items-center justify-center shrink-0 mb-5 shadow-2xs">
            <DoorOpen className="w-8 h-8" strokeWidth={1.6} />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium text-[var(--mut)] bg-[var(--sub)] border border-[var(--bd)] mb-3">
            Classroom lookup
          </span>

          <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)] max-w-lg">
            Select or Search a Room Number
          </h3>

          <p className="text-[14.5px] sm:text-[15.5px] text-[var(--mut)] leading-relaxed max-w-lg mt-3 mb-8">
            Type any classroom number in the search bar above or pick from popular campus rooms below to inspect today&apos;s full schedule and real-time status.
          </p>

          {allRooms.length > 0 && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-3 pt-6 border-t border-[var(--bd)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
                Popular Classrooms
              </span>
              <div className="flex flex-wrap justify-center gap-2.5">
                {allRooms.slice(0, 10).map((room) => (
                  <button
                    key={room}
                    type="button"
                    onClick={() => handleSelectRoom(room)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] text-xs font-mono font-semibold text-[var(--fg)] bg-[var(--sub)] border border-[var(--bd)] hover:bg-[var(--fg)] hover:text-[var(--bg)] hover:border-[var(--fg)] transition-all cursor-pointer shadow-2xs"
                  >
                    <DoorOpen className="w-3.5 h-3.5 opacity-60" />
                    Room {room}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
