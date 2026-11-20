import React from "react";
import type { Teacher } from "@/lib/types";
import { FacultyCard } from "./FacultyCard";

interface FacultyGridProps {
  teachers: Teacher[];
  visibleCount: number;
  onLoadMore: () => void;
}

export function FacultyGrid({ teachers, visibleCount, onLoadMore }: FacultyGridProps) {
  const visibleTeachers = teachers.slice(0, visibleCount);
  const remaining = teachers.length - visibleCount;

  return (
    <div className="w-full">
      <div className="fgd">
        {visibleTeachers.map((teacher) => (
          <FacultyCard key={teacher.id || teacher.initial} teacher={teacher} />
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center mt-8">
          <button type="button" onClick={onLoadMore} className="btn">
            Load more ({remaining} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
