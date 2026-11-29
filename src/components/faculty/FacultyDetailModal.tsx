"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, Check, Copy, Calendar, ArrowRight, Phone } from "lucide-react";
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

  // Reset states on teacher change
  useEffect(() => {
    setImgError(false);
    setCopied(false);
  }, [teacher]);

  // Handle escape key and body scroll lock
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
      }, 2200);
    } catch {
      setToastMessage("Could not copy email");
      setTimeout(() => setToastMessage(null), 2200);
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

      {/* Modal Dialog / Mobile Bottom Sheet */}
      <div
        className={`mo ${isOpen ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="faculty-modal-title"
        style={{ "--dc": deptColor } as React.CSSProperties}
      >
        {/* Mobile drag handle bar */}
        <div className="w-10 h-1.5 rounded-full bg-[var(--bd)] mx-auto mb-4 min-[700px]:hidden" />

        {/* Close Button */}
        <button
          type="button"
          className="x"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X className="i w-5 h-5" strokeWidth={2} />
        </button>

        {/* Modal Body */}
        <div className="w-full">
          {/* Avatar (Large 112px with 30px rounded corners matching exact spec) */}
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

          {/* Name & Designation */}
          <h2 id="faculty-modal-title">{teacher.name}</h2>
          <p className="ds">{teacher.designation || "Faculty Member"}</p>

          {/* Meta Chips Row (Direct children without nested spans) */}
          <div className="rw">
            <span>
              <i style={{ backgroundColor: deptColor }} />
              {deptUpper} department
            </span>

            {teacher.initial && (
              <span>Initial {teacher.initial.toUpperCase()}</span>
            )}

            {teacher.number && (
              <a
                href={`tel:${teacher.number}`}
                aria-label={`Call ${teacher.number}`}
              >
                <Phone className="w-3.5 h-3.5 text-[var(--mut)] shrink-0" strokeWidth={1.8} />
                Call {teacher.number}
              </a>
            )}
          </div>

          {/* Action Buttons */}
          <div className="ac">
            {/* Primary Action: View weekly routine */}
            <Link
              href={routineHref}
              className="p"
              onClick={onClose}
            >
              <Calendar className="w-4 h-4 mr-1.5 shrink-0" strokeWidth={1.8} />
              View weekly routine
            </Link>

            {/* Secondary Action: Copy Email with custom refined shade */}
            {teacher.email && (
              <button
                type="button"
                className={`mo-btn-email ${copied ? "copied" : ""}`}
                onClick={handleCopyEmail}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500 mr-1.5 shrink-0" strokeWidth={2.2} />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-1.5 shrink-0 opacity-80" strokeWidth={1.8} />
                    <span>Copy email</span>
                  </>
                )}
              </button>
            )}

            {/* Tertiary Action: View full profile page */}
            <Link
              href={profileHref}
              onClick={onClose}
              className="mo-btn-profile"
            >
              <span>View full profile page</span>
              <ArrowRight className="w-4 h-4 ml-1.5 shrink-0" strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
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
