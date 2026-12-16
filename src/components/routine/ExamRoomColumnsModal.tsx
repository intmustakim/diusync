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

function buildDefaultExamColumns(totalSeats?: number): ExamColumnInfo[] {
  const defaultCols = [2, 4, 6];
  if (!totalSeats || totalSeats <= 0) {
    return defaultCols.map((col) => ({ col, seats: 6 }));
  }
  const base = Math.floor(totalSeats / defaultCols.length);
  const rem = totalSeats % defaultCols.length;
  return defaultCols.map((col, idx) => ({
    col,
    seats: base + (idx < rem ? 1 : 0),
  }));
}

export function extractExamRoomDetails(item: ClassEntry): ExamRoomDetail[] {
  const rawAny = (item as any)?.raw;
  if (rawAny?.seatPlanLive === false) {
    return [];
  }

  const structuredRooms = Array.isArray(rawAny?.rooms) ? rawAny.rooms : null;
  const isSweStructured = rawAny?.seatPlanLive !== undefined && structuredRooms !== null;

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

      const finalCols =
        cols.length > 0
          ? cols
          : isSweStructured
          ? []
          : buildDefaultExamColumns(computedSeats);

      return {
        room: String(r?.room || "TBA").replace(/\s*\(\d+(?:\s*seats?)?\)\s*$/i, "").trim(),
        seats: computedSeats,
        columns: finalCols,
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
      const seatMatch = part.match(/^(.*?)\s*\((\d+)(?:\s*seats?)?\)\s*$/i);
      if (seatMatch) {
        const cleanRoom = seatMatch[1].replace(/^room\s+/i, "").trim() || seatMatch[1].trim();
        const seats = Number(seatMatch[2]);
        return {
          room: cleanRoom,
          seats,
          columns: buildDefaultExamColumns(seats),
        };
      }
      const cleanRoom = part.replace(/^room\s+/i, "").trim() || part;
      return {
        room: cleanRoom,
        columns: buildDefaultExamColumns(),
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
      <div className="sm-cd">
        <div className="sm-cdh">
          <b>
            <DoorOpen className="i" />
            {normalizeRoomLabel(roomObj.room)}
          </b>
          {roomObj.columns.length > 0 && (
            <span className="sm-c tl">
              <span className="hidden sm:inline">Your columns:&nbsp;</span>
              {roomObj.columns.map((c) => `Col-${c.col}`).join(", ")}
            </span>
          )}
          {roomObj.seats ? <em>{roomObj.seats} seats</em> : null}
        </div>

        {totalColsToShow > 0 ? (
          <div className="sm-cs">
            {Array.from({ length: totalColsToShow }, (_, i) => i + 1).map((colNum) => {
              const seatCount = colsMap.get(colNum);
              const isActive = typeof seatCount === "number" && seatCount > 0;

              if (!isActive) {
                return (
                  <div key={colNum} className="sm-col">
                    <b>Col-{colNum}</b>
                    <div className="bd" />
                  </div>
                );
              }

              return (
                <div key={colNum} className="sm-col on">
                  <b>Col-{colNum}</b>
                  <div className="bd">
                    {item.courseName || "Course"}
                    <br />
                    {item.courseCode && <i>{item.courseCode}</i>}
                    <p>
                      {sectionLabel}{" "}
                      {showTeacher ? <span>({teacherCode})</span> : null}
                    </p>
                  </div>
                  <div className="ft">
                    <b>{seatCount}</b>
                    {seatCount === 1 ? "seat" : "seats"}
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
      </div>
    );
  };

  return createPortal(
    <>
      <div className="msc on" onClick={onClose} aria-hidden="true" />
      <div
        className="sm on"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exm-modal-title"
      >
        {/* Modal Header */}
        <div className="sm-h">
          <div className="sm-ch">
            {item.courseCode && <span className="sm-c am">{item.courseCode}</span>}
            {sectionLabel && (
              <span className="sm-c">
                <Users className="i" />
                {sectionLabel}
              </span>
            )}
            {showTeacher && <span className="sm-c">Teacher: {teacherCode}</span>}
            {totalSeats > 0 && <span className="sm-c tl">{totalSeats} seats total</span>}
          </div>

          <h2 id="exm-modal-title">
            {item.courseName || item.courseCode || "Exam Seat Plan"}
          </h2>

          <div className="sm-dt">
            {dateStr && (
              <span>
                <Calendar className="i" />
                {item.day ? `${item.day}, ` : ""}
                {dateStr}
              </span>
            )}
            {timeStr && (
              <span>
                <Clock className="i" />
                {timeStr}
              </span>
            )}
          </div>

          <button
            type="button"
            className="sm-x"
            onClick={onClose}
            aria-label="Close seat plan modal"
          >
            <X className="i" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="sm-b">
          {isSeatPlanPending ? (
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
            <>
              <div className="sm-bar">
                <button
                  type="button"
                  className="sm-bk"
                  onClick={() => setSelectedRoomIdx(null)}
                >
                  <ArrowLeft className="i" />
                  All rooms
                </button>

                <div className="sm-sg" role="group" aria-label="View">
                  <button
                    type="button"
                    aria-pressed={roomViewMode === "columns"}
                    onClick={() => setRoomViewMode("columns")}
                  >
                    <Columns3 className="i" />
                    Columns
                  </button>
                  <button
                    type="button"
                    aria-pressed={roomViewMode === "3d"}
                    onClick={() => setRoomViewMode("3d")}
                  >
                    <Box className="i" />
                    3D room
                  </button>
                </div>
              </div>

              {rooms.length > 1 && (
                <div className="sm-tb" role="group" aria-label="Room">
                  {rooms.map((r, idx) => (
                    <button
                      key={`${r.room}-${idx}`}
                      type="button"
                      aria-pressed={idx === selectedRoomIdx}
                      onClick={() => setSelectedRoomIdx(idx)}
                    >
                      {normalizeRoomLabel(r.room)}
                    </button>
                  ))}
                </div>
              )}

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
            <>
              <div className="sm-t">
                <h3>
                  <DoorOpen className="i" />
                  Select a room
                </h3>
                <span className="sm-ct">
                  {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
                </span>
              </div>
              <p className="sm-sb">Choose a room to see your column seat layout.</p>

              <div className="sm-rl">
                {rooms.map((r, idx) => {
                  const colCount = r.columns.length;
                  const activeColSet = new Set(r.columns.filter((c) => c.seats > 0).map((c) => c.col));
                  const maxC = r.columns.length > 0 ? Math.max(6, ...r.columns.map((c) => c.col)) : 6;
                  const cleanRoomCode = r.room
                    .replace(/^room\s+/i, "")
                    .replace(/\s*\(.*?\)\s*/g, "")
                    .trim();
                  const prefix = cleanRoomCode.split("-")[0] || cleanRoomCode;

                  return (
                    <div key={`${r.room}-${idx}`} className="sm-r">
                      <div className="sm-rt">
                        <span className="sm-ri">
                          <b>{prefix}</b>
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <b>{normalizeRoomLabel(r.room)}</b>
                          <small>
                            {colCount > 0
                              ? `${colCount} active ${colCount === 1 ? "column" : "columns"} · ${r.columns
                                  .map((c) => `Col-${c.col}`)
                                  .join(", ")}`
                              : "Tap to view room details"}
                          </small>
                        </div>
                        {r.seats ? (
                          <span className="sm-rs sm-rs-mob">
                            <b>{r.seats}</b> seats
                          </span>
                        ) : null}
                      </div>

                      <div className="sm-mm" aria-hidden="true">
                        {Array.from({ length: maxC }, (_, i) => i + 1).map((c) => (
                          <i key={c} className={activeColSet.has(c) ? "on" : ""} title={`Col-${c}`} />
                        ))}
                      </div>

                      <div className="sm-ra">
                        {r.seats ? (
                          <span className="sm-rs sm-rs-desk">
                            <b>{r.seats}</b> seats
                          </span>
                        ) : null}
                        <button
                          type="button"
                          className="sm-ab p"
                          onClick={() => {
                            setRoomViewMode("3d");
                            setSelectedRoomIdx(idx);
                          }}
                        >
                          <Box className="i" />
                          3D room
                        </button>
                        <button
                          type="button"
                          className="sm-ab s"
                          onClick={() => {
                            setRoomViewMode("columns");
                            setSelectedRoomIdx(idx);
                          }}
                        >
                          <Columns3 className="i" />
                          View columns
                          <ChevronRight className="i" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {!isSeatPlanPending && approvedBy && (
            <div className="sm-ft">
              <ShieldCheck className="i" />
              <span>Approved by {approvedBy}</span>
            </div>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}
