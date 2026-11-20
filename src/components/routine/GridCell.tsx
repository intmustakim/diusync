import React from "react";
import type { ClassEntry } from "@/lib/types";

interface GridCellProps {
  entries: ClassEntry[];
  isTeacherView?: boolean;
}

export function GridCell({ entries, isTeacherView = false }: GridCellProps) {
  if (!entries || entries.length === 0) {
    return <div className="ce">—</div>;
  }

  return (
    <div className="cc">
      <div className="flex flex-col gap-2">
        {entries.map((entry, idx) => {
          const faculty = entry.teacherInitials || entry.facultyCode || entry.teacher || "";
          const code = entry.courseCode
            ? `${entry.courseCode}${entry.labSection ? ` (${entry.labSection})` : ""}`
            : "";
          const subInfo = isTeacherView
            ? `${entry.batch ? `Batch ${entry.batch} · ` : ""}Sec: ${entry.section || "—"}`
            : faculty;

          return (
            <div key={entry.id || idx} className={idx > 0 ? "pt-2 border-t border-[var(--bd)]" : ""}>
              <b>{code}</b>
              {entry.courseName && <span className="nm">{entry.courseName}</span>}
              {subInfo && <span className="fa">{subInfo}</span>}
              {entry.room && <span className="rm">Room: {entry.room}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
