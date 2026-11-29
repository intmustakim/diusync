"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Teacher } from "@/lib/types";
import { useFacultyImage } from "@/hooks/use-faculty-image";
import { normalizeMediaUrl } from "@/lib/utils";

interface FacultyCardProps {
  teacher: Teacher;
  deptColor: string;
  onSelect: (teacher: Teacher) => void;
}

export function getFacultyInitials(name?: string): string {
  if (!name) return "FM";
  const skip: Record<string, boolean> = {
    "dr.": true,
    dr: true,
    "prof.": true,
    professor: true,
    "mr.": true,
    "ms.": true,
    "md.": true,
    md: true,
    "a.h.m": true,
    "a.h.m.": true,
  };
  const words = name
    .split(/\s+/)
    .filter((x) => x && !skip[x.toLowerCase()] && /[A-Za-z]/.test(x.charAt(0)));
  const initials = words.slice(0, 2).map((x) => x.charAt(0)).join("");
  return (initials || name.charAt(0) || "F").toUpperCase();
}

export function FacultyCard({ teacher, deptColor, onSelect }: FacultyCardProps) {
  const [imgError, setImgError] = useState(false);
  const { imageUrl } = useFacultyImage(
    teacher.id,
    teacher.department || "swe",
    teacher.name,
    teacher.designation
  );

  const rawPhoto = normalizeMediaUrl(teacher.imageUrl || imageUrl);
  const isComingSoon = rawPhoto?.toLowerCase().includes("coming_soon");
  const hasPhoto = Boolean(rawPhoto) && !isComingSoon && !imgError;
  const initials = getFacultyInitials(teacher.name);
  const deptLabel =
    teacher.department && teacher.department !== "General"
      ? teacher.department.toUpperCase()
      : "DIU";

  return (
    <button
      type="button"
      className="fd-c group"
      style={{ "--dc": deptColor } as React.CSSProperties}
      onClick={() => onSelect(teacher)}
      aria-label={`View details of ${teacher.name || "Faculty member"}`}
    >
      {/* Avatar */}
      <span className="fd-av" style={{ "--dc": deptColor } as React.CSSProperties}>
        {initials}
        {hasPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={rawPhoto!}
            alt={teacher.name || "Faculty Member"}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        )}
      </span>

      {/* Name and Designation */}
      <div className="fd-bd">
        <h3>{teacher.name || "Unknown Faculty"}</h3>
        <p>{teacher.designation || "Faculty Member"}</p>
      </div>

      {/* Footer Badge & Arrow */}
      <div className="fd-ft">
        <span className="fd-dp">
          <i style={{ backgroundColor: deptColor }} />
          {deptLabel}
        </span>
        <span className="fd-ar" aria-hidden="true">
          <ArrowRight className="i w-4 h-4" strokeWidth={1.7} />
        </span>
      </div>
    </button>
  );
}
