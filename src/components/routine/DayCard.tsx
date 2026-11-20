import React from "react";
import type { ClassEntry } from "@/lib/types";
import { timeToMinutes } from "@/lib/normalize";
import { ClassRow } from "./ClassRow";
import "./routine-view.css";

interface DayCardProps {
  dayName: string;
  isToday: boolean;
  entries: ClassEntry[];
  section: string;
  isTeacherView?: boolean;
}

export function DayCard({
  dayName,
  isToday,
  entries,
  section,
  isTeacherView = false,
}: DayCardProps) {
  const count = entries.length;
  const countText = `${count} class${count > 1 ? "es" : ""}`;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return (
    <div className={`rt-dy${isToday ? " td" : ""}`}>
      <div className="rt-dn">
        <b>
          {dayName}
          {isToday && <span className="rt-tb">Today</span>}
        </b>
        <small>{countText}</small>
      </div>

      <div>
        {entries.map((entry, idx) => {
          const startMin = timeToMinutes(entry.startTime);
          const endMin = timeToMinutes(entry.endTime);
          const isLive = isToday && currentMinutes >= startMin && currentMinutes < endMin;

          return (
            <ClassRow
              key={entry.id || idx}
              entry={entry}
              section={section}
              isTeacherView={isTeacherView}
              isLive={isLive}
            />
          );
        })}
      </div>
    </div>
  );
}
