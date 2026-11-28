"use client";

import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { useGlobalLiveVersionIds, useAllGlobalClasses, useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { timeToMinutes } from "@/lib/normalize";
import { collectTeachers, teacherKey } from "@/lib/teachers";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";
import {
  Users,
  X,
  Plus,
  Calendar,
  Clock,
  ChevronDown,
  Copy,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import "./routine-matcher.css";

const SLOTS: [string, string][] = [
  ["8:30 AM", "10:00 AM"],
  ["10:00 AM", "11:30 AM"],
  ["11:30 AM", "1:00 PM"],
  ["1:00 PM", "2:30 PM"],
  ["2:30 PM", "4:00 PM"],
  ["4:00 PM", "5:30 PM"],
  ["5:30 PM", "7:00 PM"],
];

const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const AB = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const PAL = [
  "#2563eb",
  "#f59e0b",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#0d9488",
  "#f97316",
  "#64748b",
];

function pcol(i: number) {
  return PAL[i % PAL.length];
}

// Convert Saturday-based day index (0: Sat, 1: Sun, ..., 6: Fri)
function getTodayIndex(): number {
  return (new Date().getDay() + 1) % 7;
}

interface ParticipantOption {
  id: string;
  label: string;
  type: "Section" | "Teacher";
  department: string;
  batch?: string;
  section?: string;
}

function RoutineMatcherContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const { versionIds, loading: versionLoading } = useGlobalLiveVersionIds();
  const { classes, loading: classesLoading } = useAllGlobalClasses(versionIds);
  const { departments, loading: deptsLoading } = useDepartments();

  const [people, setPeople] = useState<string[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("swe");
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [mode, setMode] = useState<"all" | "alm">("all");
  const [selectedSlots, setSelectedSlots] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const todayIndex = useMemo(() => getTodayIndex(), []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  // Sync default department when departments load
  useEffect(() => {
    if (departments.length > 0) {
      const hasSwe = departments.some((d) => d.id.toLowerCase() === "swe");
      if (!selectedDept || selectedDept === "swe") {
        setSelectedDept(hasSwe ? "swe" : departments[0].id.toLowerCase());
      }
    }
  }, [departments, selectedDept]);

  // Read initial participants from URL
  useEffect(() => {
    const pParam = searchParams.get("p");
    if (pParam) {
      const parts = pParam
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        setPeople(Array.from(new Set(parts)).slice(0, 8));
      }
    }
  }, [searchParams]);

  // Update URL query parameters when participants change
  const updateUrl = (newPeople: string[]) => {
    const params = new URLSearchParams(window.location.search);
    if (newPeople.length > 0) {
      params.set("p", newPeople.join(","));
    } else {
      params.delete("p");
    }
    const newUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    window.history.replaceState(null, "", newUrl);
  };

  // Collect all sections and teachers across classes
  const { availableOptions } = useMemo(() => {
    const sectionsMap = new Map<string, ParticipantOption>();
    const teacherMap = new Map<string, { initials: string; dept: string }>();

    classes.forEach((c) => {
      const d = (c.department || "").trim().toLowerCase();
      if (d && c.batch && c.section) {
        const batchNum = c.batch.trim();
        const secName = c.section.trim();
        const secId = `${d}-${batchNum}-${secName}`;
        if (!sectionsMap.has(secId)) {
          sectionsMap.set(secId, {
            id: secId,
            label: `${batchNum}-${secName}`,
            type: "Section",
            department: d,
            batch: batchNum,
            section: secName,
          });
        }
      }

      if (c.teacherInitials) {
        const initials = c.teacherInitials.trim().toUpperCase();
        if (initials) {
          const tKey = `${initials}-${d}`;
          if (!teacherMap.has(tKey)) {
            teacherMap.set(tKey, { initials, dept: d });
          }
        }
      }
    });

    // 1. Sort sections: Department -> Batch (numeric) -> Section (natural alphanumeric A, B, C, ...)
    const sectionOpts: ParticipantOption[] = Array.from(sectionsMap.values()).sort((a, b) => {
      if (a.department !== b.department) {
        return a.department.localeCompare(b.department);
      }
      const numA = parseInt(a.batch || "", 10);
      const numB = parseInt(b.batch || "", 10);
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
        return numA - numB;
      }
      if (a.batch !== b.batch) {
        return (a.batch || "").localeCompare(b.batch || "", undefined, { numeric: true });
      }
      return (a.section || "").localeCompare(b.section || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });

    // 2. Sort teachers alphabetically
    const teacherOpts: ParticipantOption[] = Array.from(teacherMap.values())
      .map(({ initials, dept }) => ({
        id: initials,
        label: initials,
        type: "Teacher" as const,
        department: dept,
      }))
      .sort((a, b) => {
        if (a.department !== b.department) {
          return a.department.localeCompare(b.department);
        }
        return a.label.localeCompare(b.label);
      });

    return { availableOptions: [...sectionOpts, ...teacherOpts] };
  }, [classes]);

  // Autocomplete suggestions based on query and selected department
  const filteredSuggestions = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) return [];

    // Strip leading '+' or spaces if user typed "+ 48"
    const cleanedRaw = raw.replace(/^\++\s*/, "");
    const v = cleanedRaw.replace(/[ _]/g, "-");
    const vClean = cleanedRaw.replace(/[^a-z0-9]/g, "");

    const targetDept = selectedDept.toLowerCase();

    const matches = availableOptions.filter((o) => {
      if (people.includes(o.id)) return false;
      // Check department match
      const matchesDept = !targetDept || o.department === targetDept;
      if (!matchesDept) return false;

      const idLow = o.id.toLowerCase();
      const labelLow = o.label.toLowerCase();
      const idClean = idLow.replace(/[^a-z0-9]/g, "");
      const labelClean = labelLow.replace(/[^a-z0-9]/g, "");

      return (
        idLow.includes(v) ||
        labelLow.includes(v) ||
        (vClean.length > 0 && (idClean.includes(vClean) || labelClean.includes(vClean)))
      );
    });

    // Rank matching results
    matches.sort((a, b) => {
      const aId = a.id.toLowerCase();
      const bId = b.id.toLowerCase();
      const aLabel = a.label.toLowerCase();
      const bLabel = b.label.toLowerCase();

      // 1. Exact match
      const aExact = aLabel === v || aId === v;
      const bExact = bLabel === v || bId === v;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      // 2. Prefix match on label
      const aStarts = aLabel.startsWith(v);
      const bStarts = bLabel.startsWith(v);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // 3. For sections in the same batch, keep natural section alphabetical ordering (A, B, C, ...)
      if (a.type === "Section" && b.type === "Section") {
        if (a.batch === b.batch) {
          return (a.section || "").localeCompare(b.section || "", undefined, {
            numeric: true,
            sensitivity: "base",
          });
        }
        const numA = parseInt(a.batch || "", 10);
        const numB = parseInt(b.batch || "", 10);
        if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
          return numA - numB;
        }
      }

      return 0;
    });

    return matches.slice(0, 80);
  }, [query, selectedDept, availableOptions, people]);

  // Add participant
  const handleAddParticipant = (id: string) => {
    if (!id || people.includes(id)) return;
    if (people.length >= 8) {
      showToast("You can compare up to 8 at a time");
      return;
    }
    const updated = [...people, id];
    setPeople(updated);
    setSelectedSlots({});
    setQuery("");
    setDropdownOpen(false);
    updateUrl(updated);
  };

  // Remove participant
  const handleRemoveParticipant = (id: string) => {
    const updated = people.filter((p) => p !== id);
    setPeople(updated);
    setSelectedSlots({});
    updateUrl(updated);
  };

  // Pre-calculate busy maps for participants
  const busyMaps = useMemo(() => {
    const map: Record<string, number[][]> = {};

    people.forEach((p) => {
      const busyDays: number[][] = [[], [], [], [], [], [], []];

      // Determine classes for p
      let pClasses = classes;
      const parts = p.split("-");
      if (parts.length >= 3) {
        // Section: e.g. "swe-48-k"
        const dept = parts[0].toLowerCase();
        const batch = parts[1].toLowerCase();
        const sec = parts.slice(2).join("-").toLowerCase();
        pClasses = classes.filter(
          (c) =>
            (c.department || "").toLowerCase() === dept &&
            (c.batch || "").toLowerCase() === batch &&
            (c.section || "").toLowerCase() === sec
        );
      } else {
        // Teacher initials: e.g. "SD"
        const tKey = teacherKey(p);
        pClasses = classes.filter(
          (c) =>
            teacherKey(c.teacherInitials) === tKey || teacherKey(c.teacher) === tKey
        );
      }

      DAYS.forEach((dayName, dIdx) => {
        const dayClasses = pClasses.filter(
          (c) => (c.day || "").toLowerCase() === dayName.toLowerCase()
        );

        SLOTS.forEach((slot, sIdx) => {
          const slotStart = timeToMinutes(slot[0]);
          const slotEnd = timeToMinutes(slot[1]);

          const hasConflict = dayClasses.some((c) => {
            if (!c.startTime || !c.endTime) return false;
            const cStart = timeToMinutes(c.startTime);
            const cEnd = timeToMinutes(c.endTime);
            return Math.max(slotStart, cStart) < Math.min(slotEnd, cEnd);
          });

          if (hasConflict) {
            busyDays[dIdx].push(sIdx);
          }
        });
      });

      map[p] = busyDays;
    });

    return map;
  }, [people, classes]);

  // Compute cell free counts
  const { gridCells, allCount, almCount, nextSlot } = useMemo(() => {
    const n = people.length;
    if (!n) {
      return {
        gridCells: [],
        allCount: 0,
        almCount: 0,
        nextSlot: null,
      };
    }

    const cells: { busy: string[]; free: number }[][] = [];
    let all = 0;
    let alm = 0;

    for (let d = 0; d < 7; d++) {
      cells[d] = [];
      for (let s = 0; s < 7; s++) {
        const busy = people.filter((p) => busyMaps[p]?.[d]?.includes(s));
        const free = n - busy.length;
        cells[d][s] = { busy, free };

        if (free === n) {
          all++;
        } else if (n > 1 && free === n - 1) {
          alm++;
        }
      }
    }

    // Find next common free slot
    let next: { d: number; s: number; k: number; diff: number } | null = null;
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    for (let k = 0; k < 7; k++) {
      const d = (todayIndex + k) % 7;
      for (let s = 0; s < 7; s++) {
        if (
          cells[d][s].free === n &&
          (k > 0 || timeToMinutes(SLOTS[s][0]) > nowMins)
        ) {
          const diff = k * 1440 + timeToMinutes(SLOTS[s][0]) - nowMins;
          next = { d, s, k, diff };
          break;
        }
      }
      if (next) break;
    }

    return {
      gridCells: cells,
      allCount: all,
      almCount: alm,
      nextSlot: next,
    };
  }, [people, busyMaps, todayIndex]);

  // Toggle slot selection
  const handleToggleSlot = (d: number, s: number) => {
    const n = people.length;
    if (!n) return;
    const cell = gridCells[d]?.[s];
    if (!cell) return;

    const isSelectable =
      cell.free === n || (mode === "alm" && n > 1 && cell.free === n - 1);

    const slotKey = `${d}-${s}`;

    if (!isSelectable && !selectedSlots[slotKey]) {
      showToast(
        `Only slots where everyone is free can be selected${
          n > 1 ? " (or all but one in Almost mode)" : ""
        }`
      );
      return;
    }

    setSelectedSlots((prev) => {
      const next = { ...prev };
      if (next[slotKey]) {
        delete next[slotKey];
      } else {
        next[slotKey] = true;
      }
      return next;
    });
  };

  // Selected slots list sorted chronologically
  const sortedSelectedSlots = useMemo(() => {
    return Object.keys(selectedSlots)
      .map((k) => {
        const [d, s] = k.split("-").map(Number);
        return { d, s, key: k };
      })
      .sort((a, b) => a.d - b.d || a.s - b.s);
  }, [selectedSlots]);

  // Copy meeting options to clipboard
  const handleCopyMessage = () => {
    if (sortedSelectedSlots.length === 0) return;
    const txt =
      `Group meeting options (${people.join(", ")}):\n` +
      sortedSelectedSlots
        .map((x) => `- ${DAYS[x.d]} ${SLOTS[x.s][0]} - ${SLOTS[x.s][1]}`)
        .join("\n");

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => showToast("Message copied"),
        () => showToast("Could not copy")
      );
    } else {
      showToast("Clipboard not supported");
    }
  };

  // Export selected slots as an iCalendar (.ics) file
  const handleDownloadIcs = () => {
    if (sortedSelectedSlots.length === 0) return;
    const JS_DAY_MAP = [6, 0, 1, 2, 3, 4, 5]; // Sat is 6, Sun is 0...
    const pad = (n: number) => `0${n}`.slice(-2);

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//DIU Sync//Matcher//EN",
    ];

    sortedSelectedSlots.forEach((x, i) => {
      const targetDate = new Date();
      targetDate.setHours(0, 0, 0, 0);
      const dayDiff = (JS_DAY_MAP[x.d] - targetDate.getDay() + 7) % 7;
      targetDate.setDate(targetDate.getDate() + dayDiff);

      const dateStr = `${targetDate.getFullYear()}${pad(
        targetDate.getMonth() + 1
      )}${pad(targetDate.getDate())}`;

      const startMin = timeToMinutes(SLOTS[x.s][0]);
      const endMin = timeToMinutes(SLOTS[x.s][1]);

      const startTime = `${pad(Math.floor(startMin / 60))}${pad(
        startMin % 60
      )}00`;
      const endTime = `${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;

      lines.push(
        "BEGIN:VEVENT",
        `UID:diusync-mt-${i}-${Date.now()}@diusync`,
        `DTSTAMP:${dateStr}T000000`,
        `DTSTART:${dateStr}T${startTime}`,
        `DTEND:${dateStr}T${endTime}`,
        "SUMMARY:Group meeting",
        `DESCRIPTION:Participants: ${people.join(", ")}`,
        "END:VEVENT"
      );
    });

    lines.push("END:VCALENDAR");

    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "group-meeting.ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 500);

    showToast("Calendar file downloaded");
  };

  // Click outside to close autocomplete dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loading = versionLoading || classesLoading || deptsLoading;
  const isLoading = useMinLoadingTime(loading);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <PageLoader />
        <SiteFooter />
      </div>
    );
  }

  const n = people.length;

  return (
    <div className="flex min-h-screen w-full flex-col items-center">
      <main id="top" className="w-full flex-1">
        <div className="w">
          {/* Header */}
          <div className="mx-h">
            <span className="mx-ey">
              <Users className="i" />
              Schedule synchronization
            </span>
            <h1>
              Routine <mark>matcher</mark>
            </h1>
            <p className="mx-ld">
              Find common free times across multiple sections or teachers for group study or meetings.
            </p>
          </div>

          {/* Participants Panel */}
          <div className="mx-p">
            <div className="mx-ph">
              <h2>
                <Users className="i" />
                Participants
              </h2>
              <span>{n} selected</span>
            </div>

            {/* Chips */}
            <div className="mx-ch">
              {n > 0 ? (
                people.map((p, idx) => (
                  <span
                    key={p}
                    className="mx-pc"
                    style={{ "--k": pcol(idx) } as React.CSSProperties}
                  >
                    <i />
                    {p}
                    <button
                      type="button"
                      onClick={() => handleRemoveParticipant(p)}
                      aria-label={`Remove ${p}`}
                    >
                      <X className="i" />
                    </button>
                  </span>
                ))
              ) : (
                <span
                  style={{
                    color: "var(--mut)",
                    fontSize: "15px",
                    alignSelf: "center",
                  }}
                >
                  Add at least one section or teacher to begin.
                </span>
              )}
            </div>

            {/* Add Participant Controls */}
            <div className="mx-ad">
              <div className="mx-sel">
                <select
                  id="dp"
                  aria-label="Department"
                  value={selectedDept}
                  onChange={(e) => {
                    setSelectedDept(e.target.value);
                    setDropdownOpen(true);
                  }}
                >
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id.toLowerCase()}>
                      {formatDeptName(dept)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="i" />
              </div>

              <div className="mx-sb" ref={searchBoxRef}>
                <label className="mx-sf">
                  <Plus className="i" />
                  <input
                    id="q"
                    autoComplete="off"
                    placeholder="Add a section or teacher, e.g. 48-K or SD"
                    aria-label="Add participant"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setDropdownOpen(true);
                      setActiveSuggestion(0);
                    }}
                    onFocus={() => {
                      if (query.trim()) setDropdownOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (
                        e.key === "ArrowDown" &&
                        filteredSuggestions.length > 0
                      ) {
                        e.preventDefault();
                        setActiveSuggestion(
                          (prev) => (prev + 1) % filteredSuggestions.length
                        );
                      } else if (
                        e.key === "ArrowUp" &&
                        filteredSuggestions.length > 0
                      ) {
                        e.preventDefault();
                        setActiveSuggestion(
                          (prev) =>
                            (prev - 1 + filteredSuggestions.length) %
                            filteredSuggestions.length
                        );
                      } else if (e.key === "Enter") {
                        e.preventDefault();
                        if (filteredSuggestions[activeSuggestion]) {
                          handleAddParticipant(
                            filteredSuggestions[activeSuggestion].id
                          );
                        }
                      } else if (e.key === "Escape") {
                        setDropdownOpen(false);
                      }
                    }}
                  />
                </label>

                {dropdownOpen && filteredSuggestions.length > 0 && (
                  <div className="mx-dd">
                    {filteredSuggestions.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        className={idx === activeSuggestion ? "on" : ""}
                        onClick={() => handleAddParticipant(item.id)}
                        ref={(el) => {
                          if (idx === activeSuggestion && el) {
                            el.scrollIntoView({ block: "nearest" });
                          }
                        }}
                      >
                        <span>{item.id}</span>
                        <small>{item.type}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Results Area */}
          {n === 0 ? (
            <div className="mx-em">
              <b>Pick who to match</b>
              Add sections like 48-K or teacher initials like SD to see when everyone is free.
            </div>
          ) : (
            <>
              {/* Next Common Free Time Banner */}
              <div className="mx-nx">
                <div>
                  <small>
                    {allCount > 0
                      ? "Next common free time"
                      : "Common free time"}
                  </small>
                  {allCount > 0 ? (
                    nextSlot ? (
                      <>
                        <h2>
                          {DAYS[nextSlot.d]}, {SLOTS[nextSlot.s][0]} –{" "}
                          {SLOTS[nextSlot.s][1]}
                        </h2>
                        <p>
                          {nextSlot.k === 0
                            ? `Today, in ${
                                Math.floor(nextSlot.diff / 60) > 0
                                  ? `${Math.floor(nextSlot.diff / 60)}h `
                                  : ""
                              }${nextSlot.diff % 60}m`
                            : nextSlot.k === 1
                            ? "Tomorrow"
                            : DAYS[nextSlot.d]}
                        </p>
                      </>
                    ) : (
                      <h2>No more this week</h2>
                    )
                  ) : (
                    <>
                      <h2>No slot works for everyone</h2>
                      <p>
                        {almCount > 0
                          ? `${almCount} slots work if you skip one person.`
                          : "Try removing a participant."}
                      </p>
                    </>
                  )}
                </div>

                <div className="st">
                  <div>
                    <b>{allCount}</b>
                    <span>common slots</span>
                  </div>
                  <div>
                    <b>{n}</b>
                    <span>participants</span>
                  </div>
                </div>
              </div>

              {/* Match Mode Segmented Control */}
              <div className="mx-tb">
                <div className="mx-sg" role="group" aria-label="Match mode">
                  <button
                    type="button"
                    aria-pressed={mode === "all"}
                    onClick={() => setMode("all")}
                  >
                    Everyone free
                  </button>
                  {n > 1 && (
                    <button
                      type="button"
                      aria-pressed={mode === "alm"}
                      onClick={() => setMode("alm")}
                    >
                      Almost ({almCount} more)
                    </button>
                  )}
                </div>
              </div>

              {/* Weekly Heatmap Matrix */}
              <div className="mx-hm">
                <div className="mx-g">
                  <div />
                  {DAYS.map((_, dIdx) => (
                    <div
                      key={dIdx}
                      className={`mx-hd${dIdx === todayIndex ? " td" : ""}`}
                    >
                      {AB[dIdx]}
                    </div>
                  ))}

                  {SLOTS.map((slot, sIdx) => (
                    <div key={sIdx} style={{ display: "contents" }}>
                      <div className="mx-tl">
                        {slot[0].replace(":00", "").replace(" ", "")}
                      </div>

                      {DAYS.map((_, dIdx) => {
                        const cell = gridCells[dIdx]?.[sIdx] || {
                          busy: [],
                          free: 0,
                        };
                        const isAll = cell.free === n;
                        const isAlm = n > 1 && cell.free === n - 1;
                        const slotKey = `${dIdx}-${sIdx}`;
                        const isSelected = !!selectedSlots[slotKey];

                        let cls = "";
                        if (isAll) cls = " all";
                        else if (isAlm) cls = " alm";
                        if (isSelected) cls += " sel";

                        return (
                          <button
                            key={dIdx}
                            type="button"
                            className={`mx-cl${cls}`}
                            onClick={() => handleToggleSlot(dIdx, sIdx)}
                            aria-label={`${DAYS[dIdx]} ${slot[0]}, ${cell.free} of ${n} free`}
                          >
                            {isAll || isAlm ? `${cell.free}/${n}` : ""}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="mx-lg">
                <span>
                  <i style={{ background: "#16a34a" }} />
                  Everyone free
                </span>
                <span>
                  <i
                    style={{
                      background: "color-mix(in srgb, #16a34a 28%, transparent)",
                    }}
                  />
                  All but one
                </span>
                <span>
                  <i style={{ background: "var(--sub)" }} />
                  Busy
                </span>
              </div>

              {/* Day-by-Day Slot List */}
              <div className="mx-ds">
                {DAYS.map((dayName, dIdx) => {
                  const daySlots: number[] = [];
                  for (let s = 0; s < 7; s++) {
                    const f = gridCells[dIdx]?.[s]?.free || 0;
                    if (f === n || (mode === "alm" && n > 1 && f === n - 1)) {
                      daySlots.push(s);
                    }
                  }

                  const freeCount = daySlots.filter(
                    (s) => gridCells[dIdx]?.[s]?.free === n
                  ).length;

                  return (
                    <div
                      key={dayName}
                      className={`mx-d${dIdx === todayIndex ? " td" : ""}`}
                    >
                      <div className="mx-dh">
                        <b>
                          {dayName}
                          {dIdx === todayIndex && (
                            <span className="mx-dh-today">Today</span>
                          )}
                        </b>
                        <span>
                          {freeCount} slot{freeCount === 1 ? "" : "s"} free
                        </span>
                      </div>

                      {daySlots.length > 0 ? (
                        <div className="mx-sl">
                          {daySlots.map((s) => {
                            const cell = gridCells[dIdx]?.[s];
                            const isAlmost = cell?.free !== n;
                            const slotKey = `${dIdx}-${s}`;
                            const isSelected = !!selectedSlots[slotKey];

                            return (
                              <button
                                key={s}
                                type="button"
                                className={`mx-s${isAlmost ? " alm" : ""}${
                                  isSelected ? " sel" : ""
                                }`}
                                onClick={() => handleToggleSlot(dIdx, s)}
                              >
                                <i />
                                {SLOTS[s][0]} - {SLOTS[s][1]}
                                {isAlmost && cell?.busy?.[0] && (
                                  <em>{cell.busy[0]} busy</em>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mx-nn">No common free slots</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Sticky Selected Slots Action Bar */}
              {sortedSelectedSlots.length > 0 && (
                <div className="mx-bar">
                  <b>
                    {sortedSelectedSlots.length} slot
                    {sortedSelectedSlots.length === 1 ? "" : "s"} selected
                  </b>
                  <button type="button" onClick={handleCopyMessage}>
                    <Copy className="i" />
                    Copy message
                  </button>
                  <button type="button" onClick={handleDownloadIcs}>
                    <CalendarDays className="i" />
                    Calendar file
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSlots({})}
                  >
                    <X className="i" />
                    Clear
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Floating Toast Notification */}
      <div
        className={`mx-ts${toastMessage ? " on" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>

      <SiteFooter />
    </div>
  );
}

export default function RoutineMatcherPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading...
        </div>
      }
    >
      <RoutineMatcherContent />
    </Suspense>
  );
}
