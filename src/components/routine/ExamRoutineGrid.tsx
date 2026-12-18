import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, Armchair, ChevronRight, MapPin, Target } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { formatTime, timeToMinutes } from "@/lib/normalize";
import { RoutineEmptyState } from "./RoutineEmptyState";
import {
  ExamRoomColumnsModal,
  getSeatPlanTriggerInfo,
} from "./ExamRoomColumnsModal";

export interface ExamDateColumn {
  key: string;
  date: string;
  day: string;
  dayShort: string;
  formattedDate: string;
  timestamp: number;
}

export interface ExamSlot {
  label: string;
  start: string | null;
  end: string | null;
  minStart: number;
  minEnd: number;
}

/** Extracts clean DD/MM/YYYY date substring from raw string */
export function cleanExamDate(raw: string | null | undefined): string {
  if (!raw) return "";
  const match = raw.match(/(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/);
  if (match) return match[1];
  return raw.trim().split(/\s+/)[0] || "";
}

/** Parses date string "DD/MM/YYYY" or "YYYY-MM-DD" into timestamp for sorting */
export function parseExamDateTimestamp(rawDate: string | null | undefined): number {
  if (!rawDate) return 0;
  const cleaned = cleanExamDate(rawDate);
  const dmy = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmy) {
    const year = Number(dmy[3]);
    const fullYear = year < 100 ? 2000 + year : year;
    return new Date(fullYear, Number(dmy[2]) - 1, Number(dmy[1])).getTime();
  }
  const ymd = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3])).getTime();
  }
  const parsed = new Date(cleaned).getTime();
  return isNaN(parsed) ? 0 : parsed;
}

export function getDayFromDate(dateStr: string): string {
  const ts = parseExamDateTimestamp(dateStr);
  if (!ts) return "Day";
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date(ts).getDay()] || "Day";
}

export function formatExamDisplayDate(rawDate: string): string {
  const ts = parseExamDateTimestamp(rawDate);
  if (!ts) return rawDate;
  const d = new Date(ts);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function getExamSlots(classes: ClassEntry[]): ExamSlot[] {
  const map = new Map<string, ExamSlot>();
  for (const entry of classes) {
    const minStart = timeToMinutes(entry.startTime);
    const minEnd = timeToMinutes(entry.endTime);
    const key = `${minStart}|${minEnd}`;
    if (!map.has(key)) {
      map.set(key, {
        label: `${formatTime(entry.startTime)} - ${formatTime(entry.endTime)}`,
        start: entry.startTime,
        end: entry.endTime,
        minStart,
        minEnd,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.minStart - b.minStart);
}

export function ExamRoutineGrid({
  classes,
  allDates,
  examLabel,
}: {
  classes: ClassEntry[];
  allDates?: string[];
  examLabel?: string;
}) {
  const [activeView, setActiveView] = useState<"today" | "all">("all");
  const [selectedExamForRooms, setSelectedExamForRooms] = useState<ClassEntry | null>(null);
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

  // Deduplicate classes so the same exam is never rendered more than once per slot/date
  const uniqueClasses = useMemo(() => {
    const seen = new Set<string>();
    return classes.filter((c) => {
      const d = cleanExamDate(c.date || (c as any).raw?.date) || String(c.day).trim().toLowerCase();
      const sStart = (c.startTime || "").trim();
      const sEnd = (c.endTime || "").trim();
      const code = (c.courseCode || "").replace(/\s+/g, "").toUpperCase();
      const b = (c.batch || "").trim();
      const maj = ((c as any).major || "").trim();
      const key = `${code}_${d}_${sStart}_${sEnd}_${b}_${maj}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [classes]);

  const slots = useMemo(() => getExamSlots(uniqueClasses), [uniqueClasses]);

  // Derive unique date columns sorted chronologically
  const dateColumns = useMemo<ExamDateColumn[]>(() => {
    const dateMap = new Map<string, { date: string; day: string }>();

    // If explicit allDates provided, use them
    if (allDates && allDates.length > 0) {
      for (const d of allDates) {
        const cleanD = cleanExamDate(d);
        if (cleanD && !dateMap.has(cleanD)) {
          const matching = uniqueClasses.find((c) => cleanExamDate(c.date) === cleanD);
          const computedDay = matching?.day ? String(matching.day) : getDayFromDate(cleanD);
          dateMap.set(cleanD, {
            date: cleanD,
            day: computedDay,
          });
        }
      }
    }

    // Also collect all dates present in the current classes
    for (const entry of uniqueClasses) {
      const d = cleanExamDate(entry.date || (entry as any).raw?.date);
      if (d && !dateMap.has(d)) {
        const computedDay = entry.day ? String(entry.day) : getDayFromDate(d);
        dateMap.set(d, {
          date: d,
          day: computedDay,
        });
      }
    }

    // If no dates found at all, fallback to days
    if (dateMap.size === 0) {
      for (const entry of uniqueClasses) {
        const d = String(entry.day);
        if (!dateMap.has(d)) {
          dateMap.set(d, { date: d, day: d });
        }
      }
    }

    return [...dateMap.values()]
      .map((item) => {
        const ts = parseExamDateTimestamp(item.date);
        return {
          key: item.date,
          date: item.date,
          day: item.day,
          dayShort: item.day.slice(0, 3).toUpperCase(),
          formattedDate: formatExamDisplayDate(item.date),
          timestamp: ts,
        };
      })
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [uniqueClasses, allDates]);

  if (slots.length === 0 || dateColumns.length === 0) {
    return null;
  }

  // Pre-filter today's entries for the Today tab
  const todayColumns = dateColumns.filter((col) => col.day.toLowerCase() === todayName.toLowerCase());
  const todayHasExams = todayColumns.some((col) => {
    return uniqueClasses.some((c) => {
      const entryDate = cleanExamDate(c.date || (c as any).raw?.date);
      return entryDate && cleanExamDate(col.date)
        ? entryDate === cleanExamDate(col.date)
        : String(c.day).toLowerCase() === todayName.toLowerCase();
    });
  });

  return (
    <>
      {/* 1. EXAM TIMETABLE GRID (Desktop >=900px, matches .gv in routine.html) */}
      <div className="gv" aria-label="Exam timetable grid">
        <div
          className="gt"
          style={{
            gridTemplateColumns: `110px repeat(${dateColumns.length}, minmax(175px, 1fr))`,
            minWidth: `${Math.max(1200, 110 + dateColumns.length * 175)}px`,
          }}
        >
          {/* Header Row: Time Cell */}
          <div className="tc gap-1.5">
            <Clock className="i" strokeWidth={1.7} />
            <span>Time</span>
          </div>

          {/* Header Row: Date & Day Columns */}
          {dateColumns.map((col) => {
            const isToday = col.day.toLowerCase() === todayName.toLowerCase();
            return (
              <div key={col.key} className={`gh2${isToday ? " td" : ""}`}>
                <span>{col.day}</span>
                <small>{col.date}</small>
              </div>
            );
          })}

          {/* Time Slot Rows */}
          {slots.map((slot) => {
            const formattedSlotLabel = slot.label.replace(" – ", " - ");
            return (
              <React.Fragment key={slot.label}>
                {/* Time slot column */}
                <div className="tc">{formattedSlotLabel}</div>

                {/* Exam data cells */}
                {dateColumns.map((col) => {
                  const cleanColDate = cleanExamDate(col.date);
                  const entries = uniqueClasses.filter((c) => {
                    const entryDate = cleanExamDate(c.date || (c as any).raw?.date);
                    const dateMatches = entryDate && cleanColDate ? entryDate === cleanColDate : String(c.day) === col.day;
                    if (!dateMatches) return false;

                    const sStart = timeToMinutes(c.startTime);
                    const sEnd = timeToMinutes(c.endTime);
                    return sStart === slot.minStart && sEnd === slot.minEnd;
                  });

                  if (entries.length === 0) {
                    return (
                      <div key={col.key} className="ce">
                        —
                      </div>
                    );
                  }

                  return (
                    <div key={col.key} className="cc">
                      <div className="flex flex-col gap-2">
                        {entries.map((item, pos) => {
                          const { isLive, roomCount } = getSeatPlanTriggerInfo(item);

                          return (
                            <div
                              key={item.id ?? pos}
                              className={pos > 0 ? "pt-2 border-t border-[var(--bd)]" : ""}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <b>{item.courseCode}</b>
                                {item.major && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-[4px] bg-[var(--sub)] border border-[var(--bd)] text-[var(--fg)]">
                                    {item.major}
                                  </span>
                                )}
                              </div>
                              {item.courseName && <span className="nm">{item.courseName}</span>}
                              {item.batch && (
                                <span className="fa">
                                  Batch {item.batch}{item.major ? ` · ${item.major}` : ""}
                                </span>
                              )}
                              <button
                                type="button"
                                className={`exm-grid-rm-btn ${isLive ? "is-live" : "is-pending"}`}
                                onClick={() => setSelectedExamForRooms(item)}
                                title={isLive ? "View rooms & column seat plan" : "Seat plan status"}
                              >
                                <Armchair className="w-3.5 h-3.5 shrink-0" />
                                <span>Seat Plan</span>
                                {isLive ? (
                                  <span className="exm-grid-col-tag">
                                    {roomCount} {roomCount === 1 ? "room" : "rooms"}
                                    <ChevronRight className="w-3 h-3" />
                                  </span>
                                ) : (
                                  <span className="exm-grid-soon-tag">Soon</span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 2. DATE-BY-DATE EXAM SCHEDULE LIST (All Screen Sizes, matching .lt in routine.html) */}
      <div className="lt" aria-label="Exam date schedule list">
        {/* Segmented Control: Today | Full schedule */}
        <div className="seg" role="tablist" aria-label="Exam routine views">
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "today"}
            onClick={() => setActiveView("today")}
          >
            Today
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "all"}
            onClick={() => setActiveView("all")}
          >
            Full schedule
          </button>
        </div>

        {/* Desktop Column Header (>=900px) */}
        <div className="th exam-th" aria-hidden="true">
          <span>Day</span>
          <span>Time</span>
          <span>Course</span>
          <span>Seat Plan</span>
        </div>

        <div className="dl">
          {activeView === "today" ? (
            todayHasExams ? (
              todayColumns.map((col) => {
                const dateEntries = uniqueClasses
                  .filter((c) => {
                    const entryDate = cleanExamDate(c.date || (c as any).raw?.date);
                    return entryDate && cleanExamDate(col.date)
                      ? entryDate === cleanExamDate(col.date)
                      : String(c.day).toLowerCase() === todayName.toLowerCase();
                  })
                  .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

                if (dateEntries.length === 0) return null;

                return (
                  <div key={col.key} className="dg">
                    <div className="dh">
                      <Calendar className="i" strokeWidth={1.7} />
                      <span>{col.day}</span>
                      <small className="!text-[var(--mut)] !ml-0 !w-auto">· {col.date}</small>
                      <span className="tdp">Today</span>
                      <small>
                        {dateEntries.length} {dateEntries.length === 1 ? "exam" : "exams"}
                      </small>
                    </div>
                    <div>
                      {dateEntries.map((item, idx) => {
                        const { isLive, roomCount, totalSeats } = getSeatPlanTriggerInfo(item);
                        return (
                          <div key={item.id ?? idx} className="rw exam-rw">
                            <span className="tm2">
                              <Clock className="i" strokeWidth={1.7} />
                              <span>{formatTime(item.startTime)} – {formatTime(item.endTime)}</span>
                            </span>
                            <div className="cs">
                              <b>{item.courseCode}</b>
                              {item.courseName && <span>{item.courseName}</span>}
                              <small>
                                Batch {item.batch || "48"}
                                {item.major ? ` · Major: ${item.major}` : ""}
                                {isLive && totalSeats > 0 ? ` · ${totalSeats} seats` : ""}
                              </small>
                            </div>
                            <button
                              type="button"
                              className={`rm2 exam-rm-btn ${isLive ? "is-live" : "is-pending"}`}
                              onClick={() => setSelectedExamForRooms(item)}
                              title={isLive ? "Open Seat Plan modal" : "Seat plan not published yet"}
                            >
                              <Armchair className="i" strokeWidth={1.7} />
                              <span>Seat Plan</span>
                              {isLive ? (
                                <span className="exm-rm-pill">
                                  {roomCount} {roomCount === 1 ? "room" : "rooms"}
                                  <ChevronRight className="w-3 h-3" />
                                </span>
                              ) : (
                                <span className="exm-rm-soon-pill">Soon</span>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <RoutineEmptyState type="no-exams-today" dayName={todayName} />
            )
          ) : (
            dateColumns.map((col) => {
              const dateEntries = uniqueClasses
                .filter((c) => {
                  const entryDate = cleanExamDate(c.date || (c as any).raw?.date);
                  return entryDate && cleanExamDate(col.date)
                    ? entryDate === cleanExamDate(col.date)
                    : String(c.day) === col.day;
                })
                .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

              if (dateEntries.length === 0) return null;

              const isToday = col.day.toLowerCase() === todayName.toLowerCase();

              return (
                <div key={col.key} className="dg">
                  <div className="dh">
                    <Calendar className="i" strokeWidth={1.7} />
                    <span>{col.day}</span>
                    <small className="!text-[var(--mut)] !ml-0 !w-auto">· {col.date}</small>
                    {isToday && <span className="tdp">Today</span>}
                    <small>
                      {dateEntries.length} {dateEntries.length === 1 ? "exam" : "exams"}
                    </small>
                  </div>
                  <div>
                    {dateEntries.map((item, idx) => {
                      const { isLive, roomCount, totalSeats } = getSeatPlanTriggerInfo(item);
                      return (
                        <div key={item.id ?? idx} className="rw exam-rw">
                          <span className="tm2">
                            <Clock className="i" strokeWidth={1.7} />
                            <span>{formatTime(item.startTime)} – {formatTime(item.endTime)}</span>
                          </span>
                          <div className="cs">
                            <b>{item.courseCode}</b>
                            {item.courseName && <span>{item.courseName}</span>}
                            <small>
                              Batch {item.batch || "48"}
                              {item.major ? ` · Major: ${item.major}` : ""}
                              {isLive && totalSeats > 0 ? ` · ${totalSeats} seats` : ""}
                            </small>
                          </div>
                          <button
                            type="button"
                            className={`rm2 exam-rm-btn ${isLive ? "is-live" : "is-pending"}`}
                            onClick={() => setSelectedExamForRooms(item)}
                            title={isLive ? "Open Seat Plan modal" : "Seat plan not published yet"}
                          >
                            <Armchair className="i" strokeWidth={1.7} />
                            <span>Seat Plan</span>
                            {isLive ? (
                              <span className="exm-rm-pill">
                                {roomCount} {roomCount === 1 ? "room" : "rooms"}
                                <ChevronRight className="w-3 h-3" />
                              </span>
                            ) : (
                              <span className="exm-rm-soon-pill">Soon</span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Exam Prep Quick Tools Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--bd)] bg-[var(--sub)]/60 px-4 py-3 text-xs">
        <span className="font-medium text-[var(--mu)]">
          Need to find your exam building or calculate target marks?
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/campus-map"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--fg)] transition hover:border-sky-500/50"
          >
            <MapPin className="h-3.5 w-3.5 text-sky-500" />
            DSC Room Decoder
          </Link>
          <Link
            href="/grade-predictor"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bd)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--fg)] transition hover:border-indigo-500/50"
          >
            <Target className="h-3.5 w-3.5 text-indigo-500" />
            Marks Target Simulator
          </Link>
        </div>
      </div>

      {/* Room & Column Seat Plan Modal */}
      <ExamRoomColumnsModal
        item={selectedExamForRooms}
        onClose={() => setSelectedExamForRooms(null)}
      />
    </>
  );
}
