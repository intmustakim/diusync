import React from "react";
import type { ClassEntry } from "@/lib/types";
import { posterSlots, posterCells } from "@/lib/poster";
import { formatTime } from "@/lib/normalize";
import { getCourseColor } from "./course-colors";
import "./routine-view.css";

const DAYS = [
  { name: "Saturday", short: "SAT" },
  { name: "Sunday", short: "SUN" },
  { name: "Monday", short: "MON" },
  { name: "Tuesday", short: "TUE" },
  { name: "Wednesday", short: "WED" },
  { name: "Thursday", short: "THU" },
  { name: "Friday", short: "FRI" },
] as const;

interface WeeklyGridProps {
  classes: ClassEntry[];
  isTeacherView?: boolean;
}

export function WeeklyGrid({ classes, isTeacherView = false }: WeeklyGridProps) {
  const slots = posterSlots(classes);
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

  if (slots.length === 0) {
    return null;
  }

  return (
    <div className="rt-gw" aria-label="Weekly timetable grid">
      <div className="rt-g">
        {/* Top-left empty corner */}
        <div />

        {/* Day Headers */}
        {DAYS.map((day) => {
          const isToday = day.name.toLowerCase() === todayName.toLowerCase();
          return (
            <div key={day.name} className={`rt-dh${isToday ? " td" : ""}`}>
              {day.name}
              <small>{day.short}</small>
            </div>
          );
        })}

        {/* Time Slots and Class Cells */}
        {slots.map((slot) => {
          const parts = slot.label.split(/[\s–-]+/).filter(Boolean);
          const rawStart = slot.start || parts.slice(0, 2).join(" ");
          const rawEnd = slot.end || parts.slice(2).join(" ");
          const start = formatTime(rawStart);
          const end = formatTime(rawEnd);

          return (
            <React.Fragment key={slot.label}>
              <div className="rt-tc">
                {start} -<br />
                {end}
              </div>

              {DAYS.map((day) => {
                const cellEntries = posterCells(classes, day.name, slot);
                const isToday = day.name.toLowerCase() === todayName.toLowerCase();

                if (!cellEntries || cellEntries.length === 0) {
                  return <div key={day.name} className={`rt-e${isToday ? " td" : ""}`} />;
                }

                return (
                  <div key={day.name} className="flex h-full min-w-0 flex-col gap-1.5">
                    {cellEntries.map((entry, idx) => {
                      const color = getCourseColor(entry.courseCode || "");
                      const faculty =
                        entry.teacherInitials || entry.facultyCode || entry.teacher || "";
                      const isLab = Boolean(
                        entry.labSection ||
                          entry.courseCode?.toLowerCase().endsWith("lab") ||
                          entry.courseName?.toLowerCase().includes("lab") ||
                          entry.room?.toLowerCase().includes("lab")
                      );
                      const code = entry.courseCode
                        ? `${entry.courseCode}${entry.labSection ? ` (${entry.labSection})` : ""}`
                        : "—";
                      const subInfo = isTeacherView
                        ? `${entry.batch ? `Batch ${entry.batch} · ` : ""}Sec: ${entry.section || "—"}`
                        : faculty;

                      return (
                        <div
                          key={entry.id || idx}
                          className="rt-cl h-full flex-1"
                          style={{ "--k": color } as React.CSSProperties}
                        >
                          <b>
                            {code}
                            {isLab && <span className="rt-lab">LAB</span>}
                          </b>
                          {entry.courseName && (
                            <p title={entry.courseName}>{entry.courseName}</p>
                          )}
                          <div className="f">
                            <span>{subInfo}</span>
                            <span title={entry.room || entry.rawRoom || undefined}>
                              {entry.room || entry.rawRoom || "—"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
