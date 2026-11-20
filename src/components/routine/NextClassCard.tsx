"use client";

import React, { useMemo, useState, useEffect } from "react";
import type { ClassEntry } from "@/lib/types";
import { formatTime, timeToMinutes } from "@/lib/normalize";
import { getCourseColor } from "./course-colors";
import "./routine-view.css";

const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

interface NextClassCardProps {
  classes: ClassEntry[];
}

export function NextClassCard({ classes }: NextClassCardProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const nextInfo = useMemo(() => {
    if (!classes || classes.length === 0) return null;

    // JavaScript Sunday = 0, Monday = 1... Saturday = 6
    // In DIU week: Saturday = 0, Sunday = 1, Monday = 2, Tuesday = 3, Wednesday = 4, Thursday = 5, Friday = 6
    const jsDay = now.getDay();
    const currentDiuDay = (jsDay + 1) % 7;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    let liveClass: ClassEntry | null = null;
    let upcomingClass: ClassEntry | null = null;
    let daysAhead = 0;

    for (let k = 0; k < 7 && !liveClass && !upcomingClass; k++) {
      const targetDayIndex = (currentDiuDay + k) % 7;
      const targetDayName = DAYS[targetDayIndex];

      const dayClasses = classes
        .filter((c) => String(c.day).toLowerCase() === targetDayName.toLowerCase())
        .map((c) => ({
          ...c,
          startMin: timeToMinutes(c.startTime),
          endMin: timeToMinutes(c.endTime),
        }))
        .sort((a, b) => a.startMin - b.startMin);

      for (const c of dayClasses) {
        if (k === 0 && currentMinutes >= c.startMin && currentMinutes < c.endMin) {
          liveClass = c;
          break;
        } else if (k > 0 || c.startMin > currentMinutes) {
          upcomingClass = c;
          daysAhead = k;
          break;
        }
      }
    }

    const active = liveClass || upcomingClass;
    if (!active) return null;

    const isLive = Boolean(liveClass);
    const code = active.courseCode
      ? `${active.courseCode}${active.labSection ? ` (${active.labSection})` : ""}`
      : "Class";
    const name = active.courseName || "";
    const color = getCourseColor(active.courseCode || "");
    const timeRange = `${formatTime(active.startTime)} – ${formatTime(active.endTime)}`;
    const room = active.room || "";
    const faculty = active.teacherInitials || active.facultyCode || active.teacher || "";

    if (isLive) {
      const leftMinutes = Math.max(0, timeToMinutes(active.endTime) - currentMinutes);
      const hours = Math.floor(leftMinutes / 60);
      const mins = leftMinutes % 60;
      const countdown = hours > 0 ? `${hours}h ${String(mins).padStart(2, "0")}m` : `${mins}m`;

      return {
        label: "In progress",
        code,
        name,
        color,
        timeRange,
        room,
        faculty,
        dayText: null,
        countdown,
        statusText: "left",
      };
    }

    const startMin = timeToMinutes(active.startTime);
    const diffMinutes = daysAhead * 1440 + (startMin - currentMinutes);
    const totalHours = Math.floor(diffMinutes / 60);
    const remMins = diffMinutes % 60;

    let countdown = "";
    if (totalHours >= 24) {
      const days = Math.floor(totalHours / 24);
      const hours = totalHours % 24;
      countdown = `${days}d ${hours}h`;
    } else if (totalHours > 0) {
      countdown = `${totalHours}h ${String(remMins).padStart(2, "0")}m`;
    } else {
      countdown = `${remMins}m`;
    }

    let label = "Next class today";
    let dayText: string | null = null;
    if (daysAhead === 1) {
      label = "Next class tomorrow";
    } else if (daysAhead > 1) {
      const targetDayName = DAYS[(currentDiuDay + daysAhead) % 7];
      label = `Next class · ${targetDayName}`;
      dayText = targetDayName;
    }

    return {
      label,
      code,
      name,
      color,
      timeRange,
      room,
      faculty,
      dayText,
      countdown,
      statusText: "to go",
    };
  }, [classes, now]);

  if (!nextInfo) return null;

  return (
    <div className="rt-nx" style={{ "--k": nextInfo.color } as React.CSSProperties}>
      <div>
        <span className="lb">
          <i />
          <span>{nextInfo.label}</span>
        </span>
        <h2>{nextInfo.code}</h2>
        {nextInfo.name && <p>{nextInfo.name}</p>}
        <div className="mt">
          <span>
            <svg className="i" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {nextInfo.timeRange}
          </span>
          {nextInfo.room && (
            <span>
              <svg className="i" viewBox="0 0 24 24">
                <path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" />
              </svg>
              {nextInfo.room}
            </span>
          )}
          {nextInfo.faculty && <span>Faculty {nextInfo.faculty}</span>}
          {nextInfo.dayText && <span>{nextInfo.dayText}</span>}
        </div>
      </div>
      <div className="tm">
        {nextInfo.countdown}
        <small>{nextInfo.statusText}</small>
      </div>
    </div>
  );
}

