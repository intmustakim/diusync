"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  X,
  DoorOpen,
  Calendar,
  Clock,
  Users,
  Columns3,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  Armchair,
  Box,
} from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { formatTime } from "@/lib/normalize";

const ExamRoom3DViewer = dynamic(() => import("./ExamRoom3DViewer"), {
  ssr: false,
  loading: () => (
    <div className="exm-3d-loading">
      <span>Loading 3D Exam Room...</span>
    </div>
  ),
});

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
  if (rawAny?.seatPlanLive === false) {
    return [];
  }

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
  if (!fallbackText || fallbackText === "—" || /^tba\b/i.test(fallbackText)) {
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

export function getSeatPlanTriggerInfo(item: ClassEntry): {
  isLive: boolean;
  roomCount: number;
  totalSeats: number;
} {
  const rawAny = (item as any)?.raw;
  if (rawAny?.seatPlanLive === false) {
    return { isLive: false, roomCount: 0, totalSeats: 0 };
  }
  const rooms = extractExamRoomDetails(item);
  const totalSeats =
    typeof rawAny?.total === "number"
      ? rawAny.total
      : rooms.reduce((sum, r) => sum + (r.seats || 0), 0);
  return {
    isLive: rooms.length > 0,
    roomCount: rooms.length,
    totalSeats,
  };
}

export function ExamRoomColumnsModal({
  item,
  onClose,
}: {
  item: ClassEntry | null;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [selectedRoomIdx, setSelectedRoomIdx] = useState<number | null>(null);
  const [roomViewMode, setRoomViewMode] = useState<"columns" | "3d">("columns");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Always start on Step 1 (Room List) whenever opening a different exam card
  useEffect(() => {
    setSelectedRoomIdx(null);
    setRoomViewMode("columns");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedRoomIdx !== null) {
          setSelectedRoomIdx(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [item, selectedRoomIdx, onClose]);

  if (!mounted || !item) return null;

  const rooms = extractExamRoomDetails(item);
  const rawAny = (item as any)?.raw || {};
  const isSeatPlanPending = rawAny.seatPlanLive === false || rooms.length === 0;
  const seatPlanStatus =
    (rawAny.seatPlanStatus as string | undefined) ||
    "Room numbers and column seat plans have not been published yet.";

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

  const activeRoom =
    selectedRoomIdx !== null && rooms[selectedRoomIdx] ? rooms[selectedRoomIdx] : null;

  const renderColumnGrid = (roomObj: ExamRoomDetail) => {
    const colsMap = new Map<number, number>();
    for (const c of roomObj.columns) {
      colsMap.set(c.col, (colsMap.get(c.col) || 0) + c.seats);
    }

    const maxColInData =
      roomObj.columns.length > 0 ? Math.max(...roomObj.columns.map((c) => c.col)) : 0;
    const totalColsToShow =
      maxColInData > 0
        ? Math.max(6, maxColInData % 2 === 1 ? maxColInData + 1 : maxColInData)
        : 0;

    return (
      <section className="exm-room-box">
        <div className="exm-room-hd">
          <div className="exm-room-name">
            <DoorOpen className="w-4 h-4" />
            <span>{normalizeRoomLabel(roomObj.room)}</span>
          </div>
          <div className="exm-room-stats">
            {roomObj.columns.length > 0 && (
              <span className="exm-col-summary">
                Your columns: {roomObj.columns.map((c) => `Col-${c.col}`).join(", ")}
              </span>
            )}
            {roomObj.seats ? <span className="exm-room-seats">{roomObj.seats} seats</span> : null}
          </div>
        </div>

        {totalColsToShow > 0 ? (
          <div className="exm-cols-grid">
            {Array.from({ length: totalColsToShow }, (_, i) => i + 1).map((colNum) => {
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
                    {item.courseCode && <span className="exm-col-code">{item.courseCode}</span>}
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
            })}
          </div>
        ) : (
          <div className="exm-no-cols">
            Column-by-column breakdown is not provided for this room.
          </div>
        )}
      </section>
    );
  };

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
              {showTeacher && <span className="exm-meta-pill">Teacher: {teacherCode}</span>}
              {totalSeats > 0 && (
                <span className="exm-meta-pill exm-seats-pill">{totalSeats} seats total</span>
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
            aria-label="Close seat plan modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="exm-modal-body">
          {isSeatPlanPending ? (
            /* Seat Plan Not Live Yet State */
            <div className="exm-pending-card">
              <div className="exm-pending-icon">
                <Armchair className="w-6 h-6" />
              </div>
              <h4>Seat Plan Coming Soon</h4>
              <p>{seatPlanStatus}</p>
              <span className="exm-pending-note">
                Once the department publishes the seat plan, room numbers and seat columns will appear here automatically.
              </span>
            </div>
          ) : activeRoom ? (
            /* Step 2: Selected Room's Column Layout */
            <>
              <div className="exm-step-bar">
                <button
                  type="button"
                  className="exm-back-btn"
                  onClick={() => setSelectedRoomIdx(null)}
                >
                  <ArrowLeft className="w-4 h-4" />
                  All rooms
                </button>

                <div className="exm-view-switch" role="tablist" aria-label="Room layout mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={roomViewMode === "columns"}
                    className={roomViewMode === "columns" ? "on" : ""}
                    onClick={() => setRoomViewMode("columns")}
                  >
                    <Columns3 className="w-3.5 h-3.5" />
                    <span>Columns</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={roomViewMode === "3d"}
                    className={roomViewMode === "3d" ? "on" : ""}
                    onClick={() => setRoomViewMode("3d")}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Room</span>
                  </button>
                </div>

                {rooms.length > 1 && (
                  <div className="exm-room-tabs" role="tablist" aria-label="Switch exam room">
                    {rooms.map((r, idx) => (
                      <button
                        key={`${r.room}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={idx === selectedRoomIdx}
                        className={`exm-room-tab ${idx === selectedRoomIdx ? "on" : ""}`}
                        onClick={() => setSelectedRoomIdx(idx)}
                      >
                        {normalizeRoomLabel(r.room)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {roomViewMode === "3d" ? (
                <ExamRoom3DViewer
                  room={activeRoom}
                  courseName={item.courseName || item.courseCode || "Exam Seat Plan"}
                  courseCode={item.courseCode || undefined}
                  sectionLabel={sectionLabel}
                  teacherCode={showTeacher && teacherCode ? teacherCode : undefined}
                  dateStr={dateStr ? `${item.day ? `${item.day}, ` : ""}${dateStr}` : undefined}
                  timeStr={timeStr || undefined}
                />
              ) : (
                renderColumnGrid(activeRoom)
              )}
            </>
          ) : (
            /* Step 1: Room List First */
            <>
              <div className="exm-list-head">
                <span className="exm-list-title">
                  <DoorOpen className="w-4 h-4" />
                  Select a room to view column seat layout
                </span>
                <span className="exm-list-count">
                  {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
                </span>
              </div>

              <div className="exm-room-list">
                {rooms.map((r, idx) => {
                  const colCount = r.columns.length;
                  return (
                    <div
                      key={`${r.room}-${idx}`}
                      role="button"
                      tabIndex={0}
                      className="exm-room-item"
                      onClick={() => {
                        setRoomViewMode("columns");
                        setSelectedRoomIdx(idx);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setRoomViewMode("columns");
                          setSelectedRoomIdx(idx);
                        }
                      }}
                    >
                      <div className="exm-room-item-ic">
                        <DoorOpen className="w-5 h-5" />
                      </div>
                      <div className="exm-room-item-info">
                        <b>{normalizeRoomLabel(r.room)}</b>
                        <span>
                          {colCount > 0
                            ? `${colCount} active ${colCount === 1 ? "column" : "columns"} (${r.columns
                                .map((c) => `Col-${c.col}`)
                                .join(", ")})`
                            : "Tap to view room details"}
                        </span>
                      </div>
                      <div className="exm-room-item-right">
                        {r.seats ? <span className="exm-item-seats">{r.seats} seats</span> : null}
                        <button
                          type="button"
                          className="exm-item-3d"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRoomViewMode("3d");
                            setSelectedRoomIdx(idx);
                          }}
                        >
                          <Box className="w-3.5 h-3.5" />
                          <span>3D Room</span>
                        </button>
                        <span className="exm-item-go">
                          <Columns3 className="w-3.5 h-3.5" />
                          <span>View columns</span>
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {!isSeatPlanPending && approvedBy && (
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
