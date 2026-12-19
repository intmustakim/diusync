"use client";

import { useMemo, useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import "./empty-rooms.css";

import { SiteFooter } from "@/components/SiteFooter";
import {
  useGlobalLiveVersionIds,
  useAllGlobalClasses,
  useDepartments,
} from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { timeToMinutes, todayName, normalizeDay } from "@/lib/normalize";
import { PageLoader } from "@/components/PageLoader";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { useBbaClassDirectory } from "@/hooks/use-bba-routine";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const AB = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const SLOTS = [
  { startMin: 510, endMin: 600, label: "08:30 AM - 10:00 AM", start: "08:30 AM", end: "10:00 AM" },
  { startMin: 600, endMin: 690, label: "10:00 AM - 11:30 AM", start: "10:00 AM", end: "11:30 AM" },
  { startMin: 690, endMin: 780, label: "11:30 AM - 01:00 PM", start: "11:30 AM", end: "01:00 PM" },
  { startMin: 780, endMin: 870, label: "01:00 PM - 02:30 PM", start: "01:00 PM", end: "02:30 PM" },
  { startMin: 870, endMin: 960, label: "02:30 PM - 04:00 PM", start: "02:30 PM", end: "04:00 PM" },
  { startMin: 960, endMin: 1050, label: "04:00 PM - 05:30 PM", start: "04:00 PM", end: "05:30 PM" },
  { startMin: 1050, endMin: 1140, label: "05:30 PM - 07:00 PM", start: "05:30 PM", end: "07:00 PM" },
];

const COURSE_PALETTE = ["#2563eb", "#f59e0b", "#f97316", "#10b981", "#8b5cf6", "#ec4899", "#0d9488"];

function getCourseColor(code: string): string {
  if (!code) return "#2563eb";
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash << 5) - hash + code.charCodeAt(i);
    hash |= 0;
  }
  const idx = Math.abs(hash) % COURSE_PALETTE.length;
  return COURSE_PALETTE[idx];
}

function getRoomGroup(room: string): string {
  const u = (room || "").toUpperCase().trim();
  if (u.indexOf("G1-") === 0) return "G1 labs";
  if (u.indexOf("ANX1") === 0 || u.indexOf("ANNEX") === 0) return "Annex";
  if (u.indexOf("KT-") === 0) return "Knowledge Tower";
  if (u.indexOf("R-") === 0) return "R block";
  if (/LAB/.test(u) || u === "LABS") return "Other labs";
  if (u.length > 0 && u.charAt(0) >= "0" && u.charAt(0) <= "9") return "Academic building";
  return "Other";
}

function formatBatchSection(cls: any): string {
  if (!cls) return "N/A";
  const batch = (cls.batch || "").toString().trim();
  const secRaw = (cls.section || "").toString().trim();
  const labSec = (cls.labSection || "").toString().trim();
  const fullSec =
    secRaw && labSec && !secRaw.includes(labSec)
      ? `${secRaw} (${labSec})`
      : secRaw || labSec;

  if (batch && fullSec) return `Batch ${batch} · Sec ${fullSec}`;
  if (batch) return `Batch ${batch}`;
  if (fullSec) return `Sec ${fullSec}`;
  return "N/A";
}

function EmptyRoomsContent() {
  const searchParams = useSearchParams();

  const initialTabParam = searchParams.get("tab") === "room-status" ? "s" : "e";
  const initialRoomParam = searchParams.get("room") || "";
  const initialDayParam = searchParams.get("day") || "";

  const [mode, setMode] = useState<"e" | "s">(initialTabParam);
  const [selectedDept, setSelectedDept] = useState<string>("all");

  const todayIndex = useMemo(() => {
    const day = todayName();
    const idx = DAYS.findIndex((d) => d.toLowerCase() === day.toLowerCase());
    return idx >= 0 ? idx : 0;
  }, []);

  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(() => {
    if (initialDayParam) {
      const idx = DAYS.findIndex((d) => d.toLowerCase() === initialDayParam.toLowerCase());
      if (idx >= 0) return idx;
    }
    return todayIndex;
  });

  const nowMinutes = useMemo(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }, []);

  const currentSlotIndex = useMemo(() => {
    const idx = SLOTS.findIndex((s) => nowMinutes >= s.startMin && nowMinutes < s.endMin);
    return idx >= 0 ? idx : 0;
  }, [nowMinutes]);

  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(currentSlotIndex);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"free" | "busy" | "all">("free");

  // Room Status Tab State
  const [searchRoom, setSearchRoom] = useState<string>(initialRoomParam);
  const [activeStatusRoom, setActiveStatusRoom] = useState<string>(initialRoomParam);
  const [statusGroupFilter, setStatusGroupFilter] = useState<string>("");
  const [statusDayIdx, setStatusDayIdx] = useState<number>(todayIndex);

  // Modal State
  const [modalRoom, setModalRoom] = useState<string>("");
  const [modalDayIdx, setModalDayIdx] = useState<number>(todayIndex);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes: fbClasses, loading: classesLoading } = useAllGlobalClasses(versionIds);
  const { classes: bbaClasses } = useBbaClassDirectory();
  const classes = useMemo(() => {
    if (!bbaClasses.length) return fbClasses;
    return [
      ...fbClasses,
      ...bbaClasses.map((c) => ({ ...c, department: "BBA" })),
    ];
  }, [fbClasses, bbaClasses]);
  const { departments } = useDepartments();

  // Sync with searchParams
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "room-status") setMode("s");
    else if (tabParam === "empty-rooms") setMode("e");

    const r = searchParams.get("room");
    if (r) {
      setSearchRoom(r);
      setActiveStatusRoom(r);
    }
    const d = searchParams.get("day");
    if (d) {
      const idx = DAYS.findIndex((day) => day.toLowerCase() === d.toLowerCase());
      if (idx >= 0) setSelectedDayIdx(idx);
    }
  }, [searchParams]);

  const handleModeChange = (newMode: "e" | "s") => {
    setMode(newMode);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", newMode === "s" ? "room-status" : "empty-rooms");
      window.history.replaceState({}, "", url.toString());
    }
  };

  // Extract all valid rooms and departments
  const { allRoomsList, allDepartmentsList, loading } = useMemo(() => {
    if (versionLoading || classesLoading) {
      return { allRoomsList: [], allDepartmentsList: [], loading: true };
    }

    const uniqueDepts = new Set<string>();
    const roomSet = new Set<string>();

    classes.forEach((c) => {
      if (c.department) uniqueDepts.add(c.department);
      const r = (c.room || "").trim().replace(/\.0+$/, "");
      if (
        r &&
        r.toLowerCase() !== "tba" &&
        r.toLowerCase() !== "online" &&
        r.toLowerCase() !== "null" &&
        r.toLowerCase() !== "undefined"
      ) {
        roomSet.add(r);
      }
    });

    const depts = Array.from(uniqueDepts).sort((a, b) => {
      if (a.toLowerCase() === "swe" && b.toLowerCase() !== "swe") return -1;
      if (b.toLowerCase() === "swe" && a.toLowerCase() !== "swe") return 1;
      return a.localeCompare(b);
    });

    const sortedRooms = Array.from(roomSet).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );

    return { allRoomsList: sortedRooms, allDepartmentsList: depts, loading: false };
  }, [classes, versionLoading, classesLoading]);

  // Fast room-day schedule query helper
  const getRoomSlotClass = useCallback(
    (room: string, dayIdx: number, slotIdx: number) => {
      const dayName = DAYS[dayIdx];
      const slot = SLOTS[slotIdx];
      const qStart = slot.startMin;
      const qEnd = slot.endMin;
      const cleanRoom = room.toLowerCase().trim();
      const cleanDay = normalizeDay(dayName);

      return classes.find((c) => {
        if (!c.room || !c.startTime || !c.endTime) return false;
        if (c.room.toLowerCase().trim() !== cleanRoom) return false;
        if (normalizeDay(c.day) !== cleanDay) return false;

        const cStart = timeToMinutes(c.startTime);
        const cEnd = timeToMinutes(c.endTime);
        return Math.max(qStart, cStart) < Math.min(qEnd, cEnd);
      });
    },
    [classes]
  );

  // Calculate freeUntil slot
  const getFreeUntilText = useCallback(
    (room: string, dayIdx: number, currentSlot: number) => {
      let nextOccupied = currentSlot + 1;
      while (nextOccupied < SLOTS.length && !getRoomSlotClass(room, dayIdx, nextOccupied)) {
        nextOccupied++;
      }
      if (nextOccupied >= SLOTS.length) {
        return "Free for the rest of the day";
      }
      return `Free until ${SLOTS[nextOccupied].start}`;
    },
    [getRoomSlotClass]
  );

  // Filtered rooms for Empty Rooms view
  const { roomsWithOccupancy, vacantCount, totalFilteredRooms, buildingGroups } = useMemo(() => {
    // Filter rooms by department if selected
    let candidateRooms = allRoomsList;
    if (selectedDept !== "all") {
      const deptRooms = new Set<string>();
      classes.forEach((c) => {
        if (c.department?.toLowerCase() === selectedDept.toLowerCase() && c.room) {
          deptRooms.add(c.room.trim());
        }
      });
      candidateRooms = candidateRooms.filter((r) => deptRooms.has(r));
    }

    const groupsCount: Record<string, number> = {};
    const occupancyList = candidateRooms.map((r) => {
      const g = getRoomGroup(r);
      groupsCount[g] = (groupsCount[g] || 0) + 1;
      const occupiedClass = getRoomSlotClass(r, selectedDayIdx, selectedSlotIdx);
      return {
        room: r,
        group: g,
        occupiedClass,
        isOccupied: !!occupiedClass,
      };
    });

    const vacant = occupancyList.filter((x) => !x.isOccupied).length;

    return {
      roomsWithOccupancy: occupancyList,
      vacantCount: vacant,
      totalFilteredRooms: occupancyList.length,
      buildingGroups: groupsCount,
    };
  }, [allRoomsList, selectedDept, classes, selectedDayIdx, selectedSlotIdx, getRoomSlotClass]);

  // Apply Building & Status Filter
  const displayedRoomsByGroup = useMemo(() => {
    const filtered = roomsWithOccupancy.filter((x) => {
      if (selectedGroup && x.group !== selectedGroup) return false;
      if (statusFilter === "free" && x.isOccupied) return false;
      if (statusFilter === "busy" && !x.isOccupied) return false;
      return true;
    });

    const groupMap = new Map<string, typeof filtered>();
    filtered.forEach((item) => {
      if (!groupMap.has(item.group)) groupMap.set(item.group, []);
      groupMap.get(item.group)!.push(item);
    });

    // Sort group names
    const sortedGroupNames = Array.from(groupMap.keys()).sort();
    return sortedGroupNames.map((g) => ({
      groupName: g,
      rooms: groupMap.get(g)!.sort((a, b) =>
        a.room.localeCompare(b.room, undefined, { numeric: true, sensitivity: "base" })
      ),
    }));
  }, [roomsWithOccupancy, selectedGroup, statusFilter]);

  // Open Room Modal
  const openRoomModal = (room: string) => {
    setModalRoom(room);
    setModalDayIdx(selectedDayIdx);
    setIsModalOpen(true);
  };

  const closeRoomModal = () => {
    setIsModalOpen(false);
  };

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isModalOpen) {
        closeRoomModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  // Active status room lookup info
  const matchedStatusRoom = allRoomsList.find(
    (r) => r.toLowerCase() === searchRoom.trim().toLowerCase()
  );

  // Live filtered rooms for Room Status interactive picker (replaces giant native datalist)
  const { statusBuildingGroups, filteredStatusRoomsByGroup, filteredStatusRoomCount } = useMemo(() => {
    const groupsCount: Record<string, number> = {};
    allRoomsList.forEach((r) => {
      const g = getRoomGroup(r);
      groupsCount[g] = (groupsCount[g] || 0) + 1;
    });

    const q = searchRoom.trim().toLowerCase();
    const qCompact = q.replace(/[^a-z0-9]/g, "");

    const matched = allRoomsList.filter((r) => {
      const g = getRoomGroup(r);
      if (statusGroupFilter && g !== statusGroupFilter) return false;
      if (!q) return true;
      const rLower = r.toLowerCase();
      const rCompact = rLower.replace(/[^a-z0-9]/g, "");
      return rLower.includes(q) || (qCompact.length > 0 && rCompact.includes(qCompact));
    });

    const groupMap = new Map<string, string[]>();
    matched.forEach((r) => {
      const g = getRoomGroup(r);
      if (!groupMap.has(g)) groupMap.set(g, []);
      groupMap.get(g)!.push(r);
    });

    const grouped = Array.from(groupMap.keys())
      .sort()
      .map((g) => ({
        groupName: g,
        rooms: groupMap.get(g)!.sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
        ),
      }));

    return {
      statusBuildingGroups: groupsCount,
      filteredStatusRoomsByGroup: grouped,
      filteredStatusRoomCount: matched.length,
    };
  }, [allRoomsList, searchRoom, statusGroupFilter]);

  const isLoading = useMinLoadingTime(loading || versionLoading || classesLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* Hidden Inline SVG Icon Sprites for exact matching */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden="true">
        <defs>
          <symbol id="bd2" viewBox="0 0 24 24">
            <rect x="4" y="2" width="16" height="20" rx="2" />
            <path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" />
          </symbol>
          <symbol id="door" viewBox="0 0 24 24">
            <path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" />
          </symbol>
          <symbol id="chev" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </symbol>
          <symbol id="clock" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </symbol>
          <symbol id="x3" viewBox="0 0 24 24">
            <path d="M18 6 6 18M6 6l12 12" />
          </symbol>
          <symbol id="ok2" viewBox="0 0 24 24">
            <path d="M20 6 9 17l-5-5" />
          </symbol>
        </defs>
      </svg>

      <main id="top" className="flex-1 w-full pb-16">
        <div className="w">
          {/* Header */}
          <div className="rm-h">
            <span className="rm-ey">
              <svg className="i">
                <use href="#bd2" />
              </svg>
              Campus classroom navigator
            </span>
            <h1>
              Empty rooms <mark>&amp; status</mark>
            </h1>
            <p className="rm-ld">
              Discover vacant classrooms across DIU campus towers in real time, or look up any room&rsquo;s full daily class schedule.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="rm-seg" role="group" aria-label="Mode">
            <button
              type="button"
              data-m="e"
              aria-pressed={mode === "e"}
              onClick={() => handleModeChange("e")}
            >
              <svg className="i">
                <use href="#bd2" />
              </svg>
              Empty rooms
            </button>
            <button
              type="button"
              data-m="s"
              aria-pressed={mode === "s"}
              onClick={() => handleModeChange("s")}
            >
              <svg className="i">
                <use href="#door" />
              </svg>
              Room status
            </button>
          </div>

          {/* Mode 1: Empty Rooms */}
          {mode === "e" && (
            <div id="pe">
              {/* Filter Selects */}
              <div className="rm-fl">
                <div className="rm-f">
                  <label htmlFor="fd">Department</label>
                  <div className="rm-sel">
                    <select
                      id="fd"
                      value={selectedDept}
                      onChange={(e) => setSelectedDept(e.target.value)}
                    >
                      <option value="all">All departments</option>
                      {allDepartmentsList.map((d) => {
                        const full = departments.find((dept) => dept.id === d);
                        return (
                          <option key={d} value={d}>
                            {full ? formatDeptName(full) : d.toUpperCase()}
                          </option>
                        );
                      })}
                    </select>
                    <svg className="i">
                      <use href="#chev" />
                    </svg>
                  </div>
                </div>

                <div className="rm-f">
                  <label htmlFor="fy">
                    Day {selectedDayIdx === todayIndex && <em id="td">Today</em>}
                  </label>
                  <div className="rm-sel">
                    <select
                      id="fy"
                      value={selectedDayIdx}
                      onChange={(e) => setSelectedDayIdx(Number(e.target.value))}
                    >
                      {DAYS.map((d, i) => (
                        <option key={d} value={i}>
                          {d} {i === todayIndex ? "(Today)" : ""}
                        </option>
                      ))}
                    </select>
                    <svg className="i">
                      <use href="#chev" />
                    </svg>
                  </div>
                </div>

                <div className="rm-f">
                  <label htmlFor="fs">Time slot</label>
                  <div className="rm-sel">
                    <select
                      id="fs"
                      value={selectedSlotIdx}
                      onChange={(e) => setSelectedSlotIdx(Number(e.target.value))}
                    >
                      {SLOTS.map((s, i) => (
                        <option key={s.label} value={i}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <svg className="i">
                      <use href="#chev" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Vacancy Bar */}
              <div className="rm-bar">
                <div>
                  <h2>Available rooms</h2>
                  <p>Tap any room to see its full-day schedule and upcoming sessions.</p>
                </div>
                <div className="rm-vac">
                  <b>
                    <span id="vn">{vacantCount}</span>
                    <small id="vt">of {totalFilteredRooms} vacant</small>
                  </b>
                  <div className="rm-pr">
                    <i
                      id="vp"
                      style={{
                        width: `${totalFilteredRooms ? Math.round((vacantCount / totalFilteredRooms) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Building Chips */}
              <div className="rm-ch" role="group" aria-label="Building">
                <button
                  type="button"
                  data-g=""
                  aria-pressed={selectedGroup === ""}
                  onClick={() => setSelectedGroup("")}
                >
                  All buildings
                  <em>{totalFilteredRooms}</em>
                </button>
                {Object.keys(buildingGroups)
                  .sort()
                  .map((g) => (
                    <button
                      key={g}
                      type="button"
                      data-g={g}
                      aria-pressed={selectedGroup === g}
                      onClick={() => setSelectedGroup(g)}
                    >
                      {g}
                      <em>{buildingGroups[g]}</em>
                    </button>
                  ))}
              </div>

              {/* Status Filter */}
              <div className="rm-st" role="group" aria-label="Status">
                <button
                  type="button"
                  data-v="free"
                  aria-pressed={statusFilter === "free"}
                  onClick={() => setStatusFilter("free")}
                >
                  Free
                </button>
                <button
                  type="button"
                  data-v="busy"
                  aria-pressed={statusFilter === "busy"}
                  onClick={() => setStatusFilter("busy")}
                >
                  Occupied
                </button>
                <button
                  type="button"
                  data-v="all"
                  aria-pressed={statusFilter === "all"}
                  onClick={() => setStatusFilter("all")}
                >
                  All
                </button>
              </div>

              {/* Rooms Grid */}
              <div id="gr">
                {displayedRoomsByGroup.length === 0 ? (
                  <div className="rm-em">
                    <b>{statusFilter === "free" ? "No vacant rooms" : "No rooms found"}</b>
                    Try another time slot or building.
                  </div>
                ) : (
                  displayedRoomsByGroup.map((grp) => (
                    <div key={grp.groupName}>
                      <div className="rm-gh">
                        <h3>{grp.groupName}</h3>
                        <span>
                          {grp.rooms.length} room{grp.rooms.length > 1 ? "s" : ""}
                        </span>
                        <i />
                      </div>
                      <div className="rm-gr">
                        {grp.rooms.map((item) => {
                          const freeText = getFreeUntilText(item.room, selectedDayIdx, selectedSlotIdx);
                          const cls = item.occupiedClass;
                          return (
                            <button
                              key={item.room}
                              type="button"
                              className={`rm-c ${item.isOccupied ? "bz" : ""}`}
                              onClick={() => openRoomModal(item.room)}
                            >
                              <div className="rm-r">
                                <b>{item.room}</b>
                              </div>
                              <div className="rm-r">
                                <span className={`rm-p ${item.isOccupied ? "bz" : ""}`}>
                                  {item.isOccupied ? "Occupied" : "Free"}
                                </span>
                              </div>
                              <small>
                                {item.isOccupied
                                  ? `${cls?.courseCode || "Class"} · ${formatBatchSection(cls)}`
                                  : freeText}
                              </small>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Mode 2: Room Status */}
          {mode === "s" && (
            <div id="ps">
              <div className="rm-pk">
                <div className="rm-f">
                  <label htmlFor="rq">
                    Find a room
                    {!matchedStatusRoom && (
                      <em>{filteredStatusRoomCount} {filteredStatusRoomCount === 1 ? "room" : "rooms"}</em>
                    )}
                  </label>
                  <div className="rm-search-wrap">
                    <Search className="rm-search-ico" aria-hidden="true" />
                    <input
                      className="rm-in rm-in-search"
                      id="rq"
                      placeholder="Search room number, e.g. KT-201, 409, Annex"
                      autoComplete="off"
                      value={searchRoom}
                      onChange={(e) => {
                        setSearchRoom(e.target.value);
                        const exact = allRoomsList.find(
                          (r) => r.toLowerCase() === e.target.value.trim().toLowerCase()
                        );
                        setActiveStatusRoom(exact || "");
                      }}
                    />
                    {searchRoom && (
                      <button
                        type="button"
                        className="rm-search-clr"
                        aria-label="Clear room search"
                        onClick={() => {
                          setSearchRoom("");
                          setActiveStatusRoom("");
                        }}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {!matchedStatusRoom && (
                  <div className="rm-ch" role="group" aria-label="Filter rooms by building" style={{ marginTop: "14px" }}>
                    <button
                      type="button"
                      aria-pressed={!statusGroupFilter}
                      onClick={() => setStatusGroupFilter("")}
                    >
                      All buildings <em>{allRoomsList.length}</em>
                    </button>
                    {Object.keys(statusBuildingGroups)
                      .sort()
                      .map((g) => (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={statusGroupFilter === g}
                          onClick={() => setStatusGroupFilter(g)}
                        >
                          {g} <em>{statusBuildingGroups[g]}</em>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div id="rd">
                {!matchedStatusRoom ? (
                  filteredStatusRoomsByGroup.length === 0 ? (
                    <div className="rm-em">
                      <b>No matching rooms</b>
                      Try another room number or switch building filter above.
                    </div>
                  ) : (
                    <div>
                      {filteredStatusRoomsByGroup.map((grp) => (
                        <div key={grp.groupName}>
                          <div className="rm-gh">
                            <h3>{grp.groupName}</h3>
                            <span>{grp.rooms.length} {grp.rooms.length === 1 ? "room" : "rooms"}</span>
                            <i />
                          </div>
                          <div className="rm-gr">
                            {grp.rooms.map((room) => {
                              const currentClass = getRoomSlotClass(room, todayIndex, currentSlotIndex);
                              const isBusy = !!currentClass;
                              return (
                                <button
                                  key={room}
                                  type="button"
                                  className={`rm-c${isBusy ? " bz" : ""}`}
                                  onClick={() => {
                                    setSearchRoom(room);
                                    setActiveStatusRoom(room);
                                  }}
                                >
                                  <div className="rm-r">
                                    <b>{room}</b>
                                    <span className={`rm-p${isBusy ? " bz" : ""}`}>
                                      {isBusy ? "In class" : "Free"}
                                    </span>
                                  </div>
                                  <small>
                                    {isBusy
                                      ? `${currentClass.courseCode || "Class"} · ${formatBatchSection(currentClass)}`
                                      : `${getFreeUntilText(room, todayIndex, currentSlotIndex)}`}
                                  </small>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div>
                    <div className="rm-hd">
                      <span className="ic">
                        <svg className="i">
                          <use href="#door" />
                        </svg>
                      </span>
                      <div className="min-w-0 flex-1">
                        <b>{matchedStatusRoom}</b>
                        <small>{getRoomGroup(matchedStatusRoom)}</small>
                      </div>
                      <button
                        type="button"
                        className="rm-chg-btn"
                        onClick={() => {
                          setSearchRoom("");
                          setActiveStatusRoom("");
                        }}
                      >
                        All rooms
                      </button>
                    </div>

                    {/* Day Picker */}
                    <div className="rm-days" role="group" aria-label="Day">
                      {DAYS.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          data-d={i}
                          aria-pressed={statusDayIdx === i}
                          onClick={() => setStatusDayIdx(i)}
                        >
                          <b>{AB[i]}</b>
                          <small>{i === todayIndex ? "Today" : ""}</small>
                        </button>
                      ))}
                    </div>

                    {/* Timeline */}
                    <div className="rm-tl">
                      {SLOTS.map((s, i) => {
                        const occupied = getRoomSlotClass(matchedStatusRoom, statusDayIdx, i);
                        const isNow = statusDayIdx === todayIndex && i === currentSlotIndex;
                        const courseColor = occupied
                          ? getCourseColor(occupied.courseCode || "")
                          : "#22c55e";

                        return (
                          <div
                            key={s.label}
                            className={`rm-sl ${isNow ? "now" : ""}`}
                            style={{ "--k": courseColor } as React.CSSProperties}
                          >
                            <time>
                              {s.start}
                              <small>to {s.end}</small>
                            </time>
                            {occupied ? (
                              <div className="rm-cs">
                                <i />
                                <div>
                                  <b>{occupied.courseCode || "Class"}</b>
                                  <p>
                                    {formatBatchSection(occupied)} · Faculty{" "}
                                    {occupied.teacherInitials || occupied.facultyCode || occupied.teacher || "TBA"}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <span className="rm-fr">
                                <i />
                                Free for self-study
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Campus Facility Guide */}
          <div className="gd">
            <span className="rm-ey">
              <svg className="i">
                <use href="#bd2" />
              </svg>
              Campus facility guide
            </span>
            <h2>Finding vacant classrooms &amp; collaborative study spaces at DIU</h2>
            <p className="lead2">
              A comprehensive student guide for locating quiet study rooms, group meeting zones, and vacant laboratory sessions across Daffodil Smart City campus buildings.
            </p>

            <div className="gf">
              <div style={{ "--k": "#2563eb" } as React.CSSProperties}>
                <span className="ic">
                  <svg className="i">
                    <use href="#bd2" />
                  </svg>
                </span>
                <h3>Knowledge Tower &amp; Academic Blocks</h3>
                <p>
                  Lectures across CSE, SWE, EEE, and Business departments alternate across Knowledge Tower (KT) and Academic Buildings (AB). Rooms are numbered systematically by block and floor for rapid navigation.
                </p>
              </div>

              <div style={{ "--k": "#16a34a" } as React.CSSProperties}>
                <span className="ic">
                  <svg className="i">
                    <use href="#clock" />
                  </svg>
                </span>
                <h3>Real-time occupancy algorithm</h3>
                <p>
                  DIU Sync scans routines across every departmental curriculum simultaneously. If no class is scheduled for a given 1.5-hour slot, the room is confirmed vacant for self-study.
                </p>
              </div>

              <div style={{ "--k": "#d97706" } as React.CSSProperties}>
                <span className="ic">
                  <svg className="i">
                    <use href="#door" />
                  </svg>
                </span>
                <h3>Campus etiquette &amp; lab rules</h3>
                <p>
                  Students utilizing vacant rooms must maintain quiet study etiquette, preserve whiteboard notes, keep air conditioning controls standard, and leave rooms clean before the next scheduled class commences.
                </p>
              </div>
            </div>

            <div className="gk">
              <h3>Key guidelines for using vacant classrooms</h3>
              <ul>
                <li>
                  <span className="ck">
                    <svg className="i">
                      <use href="#ok2" />
                    </svg>
                  </span>
                  <div>
                    <b>Verify upcoming slots</b>
                    <p>
                      Always check the room&rsquo;s next scheduled class session so you are prepared to vacate courteously when faculty arrive.
                    </p>
                  </div>
                </li>

                <li>
                  <span className="ck">
                    <svg className="i">
                      <use href="#ok2" />
                    </svg>
                  </span>
                  <div>
                    <b>Keep classrooms clean</b>
                    <p>
                      Food and sugary beverages other than water bottles are prohibited inside academic classrooms and computer laboratories.
                    </p>
                  </div>
                </li>

                <li>
                  <span className="ck">
                    <svg className="i">
                      <use href="#ok2" />
                    </svg>
                  </span>
                  <div>
                    <b>Computer laboratory permissions</b>
                    <p>
                      Specialized computer and network laboratories may require clearance from department lab assistants even during vacant slots.
                    </p>
                  </div>
                </li>

                <li>
                  <span className="ck">
                    <svg className="i">
                      <use href="#ok2" />
                    </svg>
                  </span>
                  <div>
                    <b>Official university events priority</b>
                    <p>
                      Make-up lectures, midterm/final exams, and official university workshops take precedence over individual study sessions.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Modal & Backdrop for Room Detail */}
      <div
        className={`msc ${isModalOpen ? "on" : ""}`}
        onClick={closeRoomModal}
        aria-hidden="true"
      />
      <div
        className={`mo ${isModalOpen ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mt"
      >
        <div className="top">
          <div>
            <h2 id="mt">{modalRoom}</h2>
            <small id="ms">
              {modalRoom ? `${getRoomGroup(modalRoom)} · ` : ""}
              {modalDayIdx === todayIndex
                ? getRoomSlotClass(modalRoom, modalDayIdx, currentSlotIndex)
                  ? "Occupied right now"
                  : "Free right now"
                : DAYS[modalDayIdx]}
            </small>
          </div>
          <button className="x" onClick={closeRoomModal} aria-label="Close">
            <svg className="i">
              <use href="#x3" />
            </svg>
          </button>
        </div>

        <div id="mb">
          {modalRoom && (
            <div>
              {/* Day Selector inside Modal */}
              <div className="rm-days" role="group" aria-label="Day">
                {DAYS.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    data-d={i}
                    aria-pressed={modalDayIdx === i}
                    onClick={() => setModalDayIdx(i)}
                  >
                    <b>{AB[i]}</b>
                    <small>{i === todayIndex ? "Today" : ""}</small>
                  </button>
                ))}
              </div>

              {/* Timeline inside Modal */}
              <div className="rm-tl">
                {SLOTS.map((s, i) => {
                  const occupied = getRoomSlotClass(modalRoom, modalDayIdx, i);
                  const isNow = modalDayIdx === todayIndex && i === currentSlotIndex;
                  const courseColor = occupied
                    ? getCourseColor(occupied.courseCode || "")
                    : "#22c55e";

                  return (
                    <div
                      key={s.label}
                      className={`rm-sl ${isNow ? "now" : ""}`}
                      style={{ "--k": courseColor } as React.CSSProperties}
                    >
                      <time>
                        {s.start}
                        <small>to {s.end}</small>
                      </time>
                      {occupied ? (
                        <div className="rm-cs">
                          <i />
                          <div>
                            <b>{occupied.courseCode || "Class"}</b>
                            <p>
                              {formatBatchSection(occupied)} · Faculty{" "}
                              {occupied.teacherInitials || occupied.facultyCode || occupied.teacher || "TBA"}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="rm-fr">
                          <i />
                          Free for self-study
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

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
