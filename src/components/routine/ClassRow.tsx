import React from "react";
import type { ClassEntry } from "@/lib/types";
import { formatTime } from "@/lib/normalize";
import { getCourseColor } from "./course-colors";
import "./routine-view.css";

interface ClassRowProps {
  entry: ClassEntry;
  section: string;
  isTeacherView?: boolean;
  isLive?: boolean;
}

export function ClassRow({
  entry,
  section,
  isTeacherView = false,
  isLive = false,
}: ClassRowProps) {
  const timeRange = `${formatTime(entry.startTime)} – ${formatTime(entry.endTime)}`;
  const faculty = entry.teacherInitials || entry.facultyCode || entry.teacher || "—";
  const courseCode = entry.courseCode
    ? `${entry.courseCode}${entry.labSection ? ` (${entry.labSection})` : ""}`
    : "—";
  const displaySection = entry.section || section;
  const isLab = Boolean(
    entry.labSection ||
      entry.courseCode?.toLowerCase().endsWith("lab") ||
      entry.courseName?.toLowerCase().includes("lab") ||
      entry.room?.toLowerCase().includes("lab")
  );
  const color = getCourseColor(entry.courseCode || "");

  const subText = isTeacherView
    ? `${entry.batch ? `Batch ${entry.batch} · ` : ""}Section ${displaySection}`
    : `Section ${displaySection} · Faculty ${faculty}`;

  return (
    <div
      className={`rt-rw${isLive ? " now" : ""}`}
      style={{ "--k": color } as React.CSSProperties}
    >
      <span className="tm">
        <svg className="i" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        {timeRange}
      </span>

      <div className="cs">
        <i />
        <div>
          <b>
            {courseCode}
            {isLab && <span className="rt-lab">LAB</span>}
          </b>
          {entry.courseName && <p>{entry.courseName}</p>}
          <small>{subText}</small>
        </div>
      </div>

      {entry.room ? (
        <span className="rt-rm">
          <svg className="i" viewBox="0 0 24 24">
            <path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" />
          </svg>
          {entry.room}
        </span>
      ) : null}
    </div>
  );
}
