"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Teacher } from "@/lib/types";
import { useFacultyImage } from "@/hooks/use-faculty-image";
import { normalizeMediaUrl } from "@/lib/utils";

interface FacultyCardProps {
  teacher: Teacher;
}

function getFacultyInitials(name?: string): string {
  if (!name) return "FM";
  const cleaned = name
    .replace(/\b(Dr|DR|Md|MD|Mr|Ms|Mst|Professor|Prof)\b\.?/gi, "")
    .replace(/\./g, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "FM";
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function FacultyCard({ teacher }: FacultyCardProps) {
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

  const profileHref = `/faculty/${teacher.department || "General"}/${teacher.initial || teacher.id}`;

  return (
    <Link
      href={profileHref}
      aria-label={`View profile of ${teacher.name || "Faculty member"}`}
      className="fc"
    >
      {/* a) Avatar */}
      <span className="av">
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={rawPhoto!}
            alt={teacher.name || "Faculty Member"}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        ) : (
          <span>{initials}</span>
        )}
      </span>

      {/* b) Name */}
      <h3>{teacher.name || "Unknown Faculty"}</h3>

      {/* c) Designation */}
      <p className="ds">{teacher.designation || "Faculty Member"}</p>

      {/* d) Flexible spacer */}
      <span className="sp" />

      {/* e) Bottom row */}
      <div className="bt2">
        <span className="dp2">
          {teacher.department && teacher.department !== "General"
            ? teacher.department.toUpperCase()
            : "DIU"}
        </span>
        <span className="go" aria-hidden="true">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
