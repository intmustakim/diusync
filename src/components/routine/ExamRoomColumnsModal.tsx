"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, DoorOpen, Calendar, Clock, Users, Columns3, ShieldCheck } from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { formatTime } from "@/lib/normalize";

export interface ExamColumnInfo {
  col: number;
  seats: number;
}

export interface ExamRoomDetail {
  room: string;
  seats?: number;
  columns: ExamColumnInfo[];
}

export function normalizeRoomLabel(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "Exam Hall";
  return /^room\b/i.test(clean) ? clean : `Room ${clean}`;
}

export function extractExamRoomDetails(item: ClassEntry): ExamRoomDetail[] {
  const rawAny = (item as any)?.raw;
  const structuredRooms = Array.isArray(rawAny?.rooms) ? rawAny.rooms : null;

  if (structuredRooms && structuredRooms.length > 0) {
    return structuredRooms.map((r: any) => {
      const cols: ExamColumnInfo[] = Array.isArray(r?.columns)
        ? r.columns
            .filter((c: any) => c && typeof c.col === "number")
            .map((c: any) => ({
              col: Number(c.col),
              seats: Number(c.seats || 0),
            }))
            .sort((a: ExamColumnInfo, b: ExamColumnInfo) => a.col - b.col)
        : [];

      const computedSeats =
        typeof r?.seats === "number"
          ? r.seats
          : cols.reduce((acc, c) => acc + c.seats, 0) || undefined;

      return {
        room: String(r?.room || "TBA").trim(),
        seats: computedSeats,
        columns: cols,
      };
    });
  }

  const fallbackText = (item.rawRoom || item.room || "").trim();
  if (!fallbackText || fallbackText === "—") {
    return [];
  }

  return fallbackText
    .split(/[•,]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const seatMatch = part.match(/^(.*?)\s*\((\d+)\s*seats?\)\s*$/i);
      if (seatMatch) {
        return {
          room: seatMatch[1].replace(/^room\s+/i, "").trim() || seatMatch[1].trim(),
          seats: Number(seatMatch[2]),
          columns: [],
        };
      }
      return {
        room: part.replace(/^room\s+/i, "").trim() || part,
        columns: [],
      };
    });
}

export function formatRoomTriggerSummary(rooms: ExamRoomDetail[]): {
  primaryText: string;
  totalSeats: number;
  hasColumns: boolean;
} {
  if (!rooms || rooms.length === 0) {
    return { primaryText: "Exam Hall", totalSeats: 0, hasColumns: false };
  }

  const totalSeats = rooms.reduce((sum, r) => sum + (r.seats || 0), 0);
  const hasColumns = rooms.some((r) => r.columns && r.columns.length > 0);

  const shortNames = rooms.map((r) => r.room.replace(/^Room\s+/i, "").trim());
  const primaryText =
    shortNames.length === 1
      ? normalizeRoomLabel(shortNames[0])
      : shortNames.length === 2
      ? `Room ${shortNames[0]}, ${shortNames[1]}`
      : `Room ${shortNames[0]}, ${shortNames[1]} +${shortNames.length - 2}`;

  return { primaryText, totalSeats, hasColumns };
}

export function ExamRoomColumnsModal({
  item,
  onClose,
}: {
  item: ClassEntry | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [item, onClose]);

  if (!mounted || !item) return null;

  const rooms = extractExamRoomDetails(item);
  const rawAny = (item as any)?.raw || {};
  const sectionLabel =
    rawAny.section ||
    (item.batch && item.section ? `${item.batch}_${item.section}` : item.batch || "Section");
  const teacherCode = item.facultyCode || item.teacherInitials || item.teacher;
  const showTeacher = teacherCode && teacherCode !== "TBA";
  const approvedBy = rawAny.approvedBy as string | undefined;
  const totalSeats =
    typeof rawAny.total === "number"
      ? rawAny.total
      : rooms.reduce((sum, r) => sum + (r.seats || 0), 0);

  const dateStr = item.date || rawAny.date || String(item.day || "");
  const timeStr =
    item.startTime && item.endTime
      ? `${formatTime(item.startTime)} – ${formatTime(item.endTime)}`
      : rawAny.slotTime || "";

  return createPortal(
    <div
      className="exm-modal-bd"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="exm-modal">
        {/* Modal Header */}
        <div className="exm-modal-hd">
          <div className="min-w-0 flex-1">
            <div className="exm-modal-badges">
              {item.courseCode && <span className="exm-code-pill">{item.courseCode}</span>}
              {sectionLabel && (
                <span className="exm-meta-pill">
                  <Users className="w-3.5 h-3.5" />
                  {sectionLabel}
                </span>
              )}
              {showTeacher && (
                <span className="exm-meta-pill">Teacher: {teacherCode}</span>
              )}
              {totalSeats > 0 && (
                <span className="exm-meta-pill exm-seats-pill">
                  {totalSeats} seats total
                </span>
              )}
            </div>

            <h3 id="exm-modal-title" className="exm-modal-title">
              {item.courseName || item.courseCode || "Exam Seat Plan"}
            </h3>

            <div className="exm-modal-sub">
              {dateStr && (
                <span>
                  <Calendar className="w-3.5 h-3.5" />
                  {item.day ? `${item.day}, ` : ""}
                  {dateStr}
                </span>
              )}
              {timeStr && (
                <span>
                  <Clock className="w-3.5 h-3.5" />
                  {timeStr}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="exm-close"
            onClick={onClose}
            aria-label="Close room seat plan modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="exm-modal-body">
          {/* Quick Scannable Column Overview */}
          {rooms.length > 0 && (
            <div className="exm-overview">
              <div className="exm-overview-lbl">
                <Columns3 className="w-3.5 h-3.5" />
                <span>Your rooms &amp; assigned columns</span>
              </div>
              <div className="exm-overview-chips">
                {rooms.map((r, idx) => {
                  const activeCols = r.columns.map((c) => `Col-${c.col}`).join(", ");
                  return (
                    <div key={idx} className="exm-ov-chip">
                      <b>{normalizeRoomLabel(r.room)}</b>
                      {activeCols ? (
                        <span className="exm-ov-cols">{activeCols}</span>
                      ) : null}
                      {r.seats ? (
                        <small>{r.seats} seats</small>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Room-by-Room Visual Column Cards */}
          {rooms.length === 0 ? (
            <div className="exm-empty">
              <DoorOpen className="w-7 h-7 opacity-60" />
              <p>Room &amp; seat column details have not been published yet for this exam.</p>
            </div>
          ) : (
            <div className="exm-rooms-stack">
              {rooms.map((roomObj, rIdx) => {
                const colsMap = new Map<number, number>();
                for (const c of roomObj.columns) {
                  colsMap.set(c.col, (colsMap.get(c.col) || 0) + c.seats);
                }

                const maxColInData =
                  roomObj.columns.length > 0
                    ? Math.max(...roomObj.columns.map((c) => c.col))
                    : 0;
                // Keep clean symmetrical rows matching SWE exam portal (at least 6, even if >6)
                const totalColsToShow =
                  maxColInData > 0
                    ? Math.max(6, maxColInData % 2 === 1 ? maxColInData + 1 : maxColInData)
                    : 0;

                return (
                  <section key={`${roomObj.room}-${rIdx}`} className="exm-room-box">
                    <div className="exm-room-hd">
                      <div className="exm-room-name">
                        <DoorOpen className="w-4 h-4" />
                        <span>{normalizeRoomLabel(roomObj.room)}</span>
                      </div>
                      <div className="exm-room-stats">
                        {roomObj.columns.length > 0 && (
                          <span className="exm-col-summary">
                            Active:{" "}
                            {roomObj.columns.map((c) => `Col-${c.col}`).join(", ")}
                          </span>
                        )}
                        {roomObj.seats ? (
                          <span className="exm-room-seats">{roomObj.seats} seats</span>
                        ) : null}
                      </div>
                    </div>

                    {totalColsToShow > 0 ? (
                      <div className="exm-cols-grid">
                        {Array.from({ length: totalColsToShow }, (_, i) => i + 1).map(
                          (colNum) => {
                            const seatCount = colsMap.get(colNum);
                            const isActive = typeof seatCount === "number" && seatCount > 0;

                            if (!isActive) {
                              return (
                                <div key={colNum} className="exm-col-card empty">
                                  <div className="exm-col-bar" />
                                  <div className="exm-col-head">Col-{colNum}</div>
                                  <div className="exm-col-empty-body" />
                                </div>
                              );
                            }

                            return (
                              <div key={colNum} className="exm-col-card active">
                                <div className="exm-col-bar" />
                                <div className="exm-col-head">Col-{colNum}</div>
                                <div className="exm-col-body">
                                  {item.courseName && (
                                    <p className="exm-col-course" title={item.courseName}>
                                      {item.courseName}
                                    </p>
                                  )}
                                  {item.courseCode && (
                                    <span className="exm-col-code">{item.courseCode}</span>
                                  )}
                                  <p className="exm-col-sec">
                                    {sectionLabel}
                                    {showTeacher ? <span> ({teacherCode})</span> : null}
                                  </p>
                                </div>
                                <div className="exm-col-foot">
                                  <span>{seatCount}</span>
                                  <small>{seatCount === 1 ? "seat" : "seats"}</small>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    ) : (
                      <div className="exm-no-cols">
                        Column breakdown is not available for this room.
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {approvedBy && (
            <div className="exm-approved">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Approved by {approvedBy}</span>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
