"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, Check, Copy, Calendar, Mail, ExternalLink } from "lucide-react";
import type { Teacher } from "@/lib/types";
import { useFacultyImage } from "@/hooks/use-faculty-image";
import { normalizeMediaUrl } from "@/lib/utils";
import { getFacultyInitials } from "./FacultyCard";

interface FacultyDetailModalProps {
  teacher: Teacher | null;
  isOpen: boolean;
  onClose: () => void;
  deptColor: string;
}

export function FacultyDetailModal({
  teacher,
  isOpen,
  onClose,
  deptColor,
}: FacultyDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const { imageUrl } = useFacultyImage(
    teacher?.id || "",
    teacher?.department || "swe",
    teacher?.name || "",
    teacher?.designation
  );

  const rawPhoto = normalizeMediaUrl(teacher?.imageUrl || imageUrl);
  const isComingSoon = rawPhoto?.toLowerCase().includes("coming_soon");
  const hasPhoto = Boolean(rawPhoto) && !isComingSoon && !imgError;

  // Reset states on change
  useEffect(() => {
    setImgError(false);
    setCopied(false);
  }, [teacher]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !teacher) return null;

  const initials = getFacultyInitials(teacher.name);
  const deptUpper = (teacher.department || "DIU").toUpperCase();
  const profileHref = `/faculty/${teacher.department || "General"}/${
    teacher.initial || teacher.id
  }`;
  const routineHref = teacher.initial
    ? `/routine?teacher=${encodeURIComponent(teacher.initial)}`
    : profileHref;

  const handleCopyEmail = async () => {
    if (!teacher.email) return;
    try {
      await navigator.clipboard.writeText(teacher.email);
      setCopied(true);
      setToastMessage("Email copied");
      setTimeout(() => {
        setCopied(false);
        setToastMessage(null);
      }, 2500);
    } catch {
      setToastMessage("Could not copy email");
      setTimeout(() => setToastMessage(null), 2500);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`msc ${isOpen ? "on" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal / Sheet */}
      <div
        className={`mo ${isOpen ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="faculty-modal-title"
        style={{ "--dc": deptColor } as React.CSSProperties}
      >
        {/* Close Button */}
        <button
          type="button"
          className="x"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X className="i w-5 h-5" strokeWidth={1.8} />
        </button>

        {/* Modal Content */}
        <div>
          {/* Avatar */}
          <span
            className="fd-av av2"
            style={{ "--dc": deptColor } as React.CSSProperties}
          >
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

          {/* Name & Title */}
          <h2 id="faculty-modal-title">{teacher.name}</h2>
          <p className="ds">{teacher.designation || "Faculty Member"}</p>

          {/* Meta Chips */}
          <div className="rw">
            <span>
              <i style={{ backgroundColor: deptColor }} />
              {deptUpper} department
            </span>
            {teacher.initial && (
              <span>Initial {teacher.initial.toUpperCase()}</span>
            )}
            {teacher.number && <span>Call {teacher.number}</span>}
          </div>

          {/* Action Buttons */}
          <div className="ac">
            <Link
              href={routineHref}
              className="p"
              onClick={onClose}
            >
              <Calendar className="w-4 h-4 mr-1" strokeWidth={1.8} />
              View weekly routine
            </Link>

            {teacher.email && (
              <button
                type="button"
                onClick={handleCopyEmail}
                className="flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" strokeWidth={2} />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" strokeWidth={1.8} />
                    <span>Copy email ({teacher.email})</span>
                  </>
                )}
              </button>
            )}

            <Link
              href={profileHref}
              onClick={onClose}
              className="text-[14px] text-[var(--mut)] hover:text-[var(--fg)] underline decoration-[var(--bd)] hover:decoration-current py-1 text-center"
            >
              View full profile page &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      <div
        className={`fd-ts ${toastMessage ? "on" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMessage}
      </div>
    </>
  );
}
