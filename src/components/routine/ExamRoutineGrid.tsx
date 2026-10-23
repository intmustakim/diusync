"use client";

import { useMemo } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { formatTime, timeToMinutes } from "@/lib/normalize";
import { DAY_STYLE } from "@/lib/poster";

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

  return (
    <div className="relative overflow-x-auto rounded-3xl border border-border/80 bg-card/90 dark:bg-card/70 p-3 sm:p-4 shadow-md dark:shadow-2xl transition-colors">
      <div
        className="min-w-[680px] sm:min-w-[850px] lg:min-w-[1000px]"
        style={{
          minWidth: `${Math.max(680, 110 + dateColumns.length * 145)}px`,
        }}
      >
        <div
          className="grid gap-2 sm:gap-2.5"
          style={{
            gridTemplateColumns: `105px repeat(${dateColumns.length}, minmax(135px, 1fr))`,
          }}
        >
          {/* Top Left: Time Header */}
          <div className="sticky left-0 z-20 flex flex-col items-center justify-center gap-1 rounded-2xl border border-border/70 bg-card/95 dark:bg-[#131924]/95 backdrop-blur-md px-2 py-3.5 text-center shadow-xs">
            <span className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-foreground">
              <Clock className="h-4 w-4 text-primary" />
              Time
            </span>
            <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest">
              SLOT
            </span>
          </div>

          {/* Date & Day Column Headers (Solid Pastel Pills) */}
          {dateColumns.map((col) => {
            const style = DAY_STYLE[col.day] || {
              bg: "#dcf1fb",
              text: "#0e7490",
              bar: "#2aa3d0",
            };

            return (
              <div
                key={col.key}
                className="flex flex-col items-center justify-center rounded-2xl p-2.5 sm:p-3 text-center transition-all shadow-xs border border-black/5 dark:border-white/10"
                style={{ backgroundColor: style.bg, color: style.text }}
              >
                {/* Day Name with Calendar Icon */}
                <span className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-black tracking-tight">
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  <span>{col.day}</span>
                </span>

                {/* Exact Exam Date text directly underneath */}
                <span className="mt-1 text-xs sm:text-sm font-black tracking-wide">
                  {col.date}
                </span>
              </div>
            );
          })}

          {/* Slots & Cells */}
          {slots.map((slot) => (
            <div key={slot.label} className="contents">
              {/* Sticky Slot Time Label */}
              <div className="sticky left-0 z-20 flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-card/95 dark:bg-[#131924]/95 backdrop-blur-md px-2 py-4 shadow-xs">
                <span className="text-center text-xs sm:text-[13px] font-black text-foreground">
                  {slot.label.split(" - ")[0]}
                </span>
                <span className="my-0.5 text-[10px] sm:text-[11px] text-muted-foreground font-semibold">to</span>
                <span className="text-center text-xs sm:text-[13px] font-black text-foreground">
                  {slot.label.split(" - ")[1]}
                </span>
              </div>

              {/* Data Cells for each Date */}
              {dateColumns.map((col) => {
                const style = DAY_STYLE[col.day] || {
                  bg: "#dcf1fb",
                  text: "#0e7490",
                  bar: "#2aa3d0",
                };

                // Find entries matching this exact date and slot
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
                    <div
                      key={col.key}
                      className="flex items-center justify-center rounded-2xl border border-border/40 bg-muted/30 dark:bg-muted/15 py-6 text-sm font-bold text-muted-foreground/40 shadow-xs"
                    >
                      —
                    </div>
                  );
                }

                return (
                  <div
                    key={col.key}
                    className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/90 dark:bg-[#131924]/80 p-3 sm:p-3.5 flex flex-col justify-center shadow-xs transition-all hover:border-border hover:shadow-sm"
                  >
                    {/* Left Accent Bar */}
                    <span
                      className="absolute top-3.5 bottom-3.5 left-2 w-1.5 rounded-full"
                      style={{ backgroundColor: style.bar }}
                    />

                    <div className="flex flex-col gap-2 pl-3">
                      {entries.map((item, pos) => (
                        <div
                          key={item.id ?? pos}
                          className={`${pos > 0 ? "border-t border-border/50 pt-2 mt-1.5" : ""}`}
                        >
                          {/* Course Code */}
                          <div className="flex items-center justify-between gap-1">
                            <p
                              className="text-xs sm:text-sm font-black leading-tight tracking-tight"
                              style={{ color: style.bar }}
                            >
                              {item.courseCode}
                            </p>
                            {item.major && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                                {item.major}
                              </span>
                            )}
                          </div>

                          {/* Course Title */}
                          {item.courseName && (
                            <p className="mt-0.5 text-[11px] sm:text-xs font-bold text-foreground line-clamp-2 leading-snug">
                              {item.courseName}
                            </p>
                          )}

                          {/* Room & Batch details */}
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="flex items-center gap-1 font-bold text-primary">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {(() => {
                                const r = item.rawRoom || item.room;
                                if (!r || r === "—") return "Exam Hall (Sitting Arrangement)";
                                if (/^\d+$/.test(r)) return `Room ${r}`;
                                return r;
                              })()}
                            </span>
                            <span className="text-muted-foreground font-medium">
                              • Batch {item.batch || "48"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
