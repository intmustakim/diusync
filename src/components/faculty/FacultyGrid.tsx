"use client";

import React from "react";
import type { Teacher } from "@/lib/types";
import { FacultyCard } from "./FacultyCard";

interface FacultyGridProps {
  teachers: Teacher[];
  view: "g" | "l";
  visibleCount: number;
  onLoadMore: () => void;
  getDeptColor: (dept?: string) => string;
  onSelectTeacher: (teacher: Teacher) => void;
}

export function FacultyGrid({
  teachers,
  view,
  visibleCount,
  onLoadMore,
  getDeptColor,
  onSelectTeacher,
}: FacultyGridProps) {
  const visibleTeachers = teachers.slice(0, visibleCount);
  const remaining = teachers.length - visibleCount;

  return (
    <div className="w-full">
      <div className={`fd-gr ${view === "l" ? "ls" : ""}`}>
        {visibleTeachers.map((teacher, idx) => {
          const deptColor = getDeptColor(teacher.department);
          return (
            <FacultyCard
              key={`${teacher.id || teacher.initial || idx}-${teacher.department}`}
              teacher={teacher}
              deptColor={deptColor}
              onSelect={onSelectTeacher}
            />
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="fd-mr">
          <button type="button" onClick={onLoadMore}>
            Load more ({remaining} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
