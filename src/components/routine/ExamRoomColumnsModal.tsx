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
  Armchair,
  Share2,
  Check,
  Box,
  MapPin,
  Eye,
  Grid3X3,
} from "lucide-react";
import type { ClassEntry } from "@/lib/types";
import { formatTime } from "@/lib/normalize";
import type { RoomViewTab } from "./ExamRoom3DViewer";

const ExamRoom3DViewer = dynamic(() => import("./ExamRoom3DViewer"), {
  ssr: false,
  loading: () => (
    <div className="exm-p-card exm-p-stage exm-p-loading">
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
  const [selectedRoomIdx, setSelectedRoomIdx] = useState<number>(0);
  const [viewTab, setViewTab] = useState<RoomViewTab>("room");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSelectedRoomIdx(0);
    setViewTab("room");
    setCopied(false);
  }, [item]);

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
  const isSeatPlanPending = rawAny.seatPlanLive === false || rooms.length === 0;
  const seatPlanStatus =
    (rawAny.seatPlanStatus as string | undefined) ||
    "Room numbers and column seat plans have not been published yet.";

  const sectionLabel =
    rawAny.section ||
    (item.batch && item.section ? `${item.batch}_${item.section}` : item.batch || "Section");
  const teacherCode = item.facultyCode || item.teacherInitials || item.teacher;
  const showTeacher = Boolean(teacherCode && teacherCode !== "TBA");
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

  const activeRoom = rooms[selectedRoomIdx] || rooms[0] || null;

  const handleShareSummary = async () => {
    if (!activeRoom) return;
    const colsText =
      activeRoom.columns.length > 0
        ? `Columns: ${activeRoom.columns.map((c) => `Col-${c.col} (${c.seats})`).join(", ")}`
        : "Column breakdown TBA";
    const text = `${item.courseCode ? `${item.courseCode} — ` : ""}${item.courseName || "Exam"}\n${
      dateStr ? `${item.day ? `${item.day}, ` : ""}${dateStr}` : ""
    }${timeStr ? ` · ${timeStr}` : ""}\n${normalizeRoomLabel(activeRoom.room)} · ${colsText}\nSection: ${sectionLabel}\n— via DIUSync`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  const renderColumnsView = (roomObj: ExamRoomDetail) => {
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
      <div className="exm-p-stagecol">
        <div className="exm-p-card exm-p-pad">
          <div className="exm-p-colhd">
            <div className="exm-p-colname">
              <DoorOpen className="w-4 h-4" />
              <span>{normalizeRoomLabel(roomObj.room)}</span>
            </div>
            {roomObj.columns.length > 0 && (
              <span className="exm-p-colpill">
                Your columns: {roomObj.columns.map((c) => `Col-${c.col}`).join(", ")}
              </span>
            )}
          </div>

          {totalColsToShow > 0 ? (
            <div className="exm-p-colsgrid">
              {Array.from({ length: totalColsToShow }, (_, i) => i + 1).map((colNum) => {
                const seatCount = colsMap.get(colNum);
                const isActive = typeof seatCount === "number" && seatCount > 0;
                return (
                  <div key={colNum} className={`exm-p-colcard ${isActive ? "active" : "empty"}`}>
                    <div className="exm-p-colbar" />
                    <div className="exm-p-coltitle">Col-{colNum}</div>
                    {isActive ? (
                      <>
                        <div className="exm-p-colbody">
                          {item.courseCode && <span className="exm-p-colcode">{item.courseCode}</span>}
                          <p>{sectionLabel}</p>
                        </div>
                        <div className="exm-p-colfoot">
                          <b>{seatCount}</b>
                          <small>{seatCount === 1 ? "seat" : "seats"}</small>
                        </div>
                      </>
                    ) : (
                      <div className="exm-p-colempty">—</div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="exm-p-nocols">
              Column-by-column breakdown is not provided for this room.
            </div>
          )}
        </div>

        <nav className="exm-p-tabbar" role="tablist" aria-label="Room views">
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="exm-p-tab"
            onClick={() => setViewTab("room")}
          >
            <Box className="w-[18px] h-[18px]" />
            <span>3D Room</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="exm-p-tab"
            onClick={() => setViewTab("mycols")}
          >
            <MapPin className="w-[18px] h-[18px]" />
            <span>My Cols</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="exm-p-tab"
            onClick={() => setViewTab("pov")}
          >
            <Eye className="w-[18px] h-[18px]" />
            <span>Front POV</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="exm-p-tab"
            onClick={() => setViewTab("plan")}
          >
            <Grid3X3 className="w-[18px] h-[18px]" />
            <span>Top Plan</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={true}
            className="exm-p-tab"
            onClick={() => setViewTab("columns")}
          >
            <Columns3 className="w-[18px] h-[18px]" />
            <span>Columns</span>
          </button>
        </nav>
      </div>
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
      <div className="exm-modal exm-p-modal">
        <div className="exm-p-scroll">
          {/* Prototype Top Navy Band */}
          <header className="exm-p-topband">
            <div className="exm-p-brandrow">
              <div className="exm-p-brandmark" aria-hidden="true">
                D
              </div>
              <div>
                <div className="exm-p-brandname">
                  DIU<span>Sync</span>
                </div>
                <div className="exm-p-brandsub">Exam Seat Plan · 3D Room</div>
              </div>
              <button
                type="button"
                className="exm-p-close"
                onClick={onClose}
                aria-label="Close seat plan modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="exm-p-chips">
              {item.courseCode && <span className="exm-p-chip final">{item.courseCode}</span>}
              {sectionLabel && <span className="exm-p-chip term">{sectionLabel}</span>}
              {showTeacher && <span className="exm-p-chip term">Teacher: {teacherCode}</span>}
              {totalSeats > 0 && <span className="exm-p-chip term">{totalSeats} seats total</span>}
            </div>

            <h2 id="exm-modal-title" className="exm-p-h1">
              {item.courseName || item.courseCode || "Exam Seat Plan"}
            </h2>
            <p className="exm-p-lede">
              See your room, your column, and your classroom layout before you walk into the exam hall. Drag to spin the room around.
            </p>
          </header>

          {isSeatPlanPending || !activeRoom ? (
            <div className="exm-p-card exm-p-pad" style={{ marginTop: 16 }}>
              <div className="exm-pending-card">
                <div className="exm-pending-icon">
                  <Armchair className="w-6 h-6" />
                </div>
                <h4>Seat Plan Coming Soon</h4>
                <p>{seatPlanStatus}</p>
                <span className="exm-pending-note">
                  Once the department publishes the seat plan, room numbers and 3D seat columns will appear here automatically.
                </span>
              </div>
            </div>
          ) : (
            <div className="exm-p-layout">
              {/* Left Sidebar */}
              <div className="exm-p-sidecol">
                <section className="exm-p-card exm-p-pad" aria-label="Exam details">
                  <h3 className="exm-p-h2">Exam Details</h3>
                  <div className="exm-p-details">
                    <div className="exm-p-detail">
                      <div className="exm-p-dicon">
                        <Calendar className="w-[18px] h-[18px]" />
                      </div>
                      <div>
                        <div className="exm-p-dlabel">Date</div>
                        <div className="exm-p-dvalue">{dateStr || "TBA"}</div>
                      </div>
                    </div>
                    <div className="exm-p-detail">
                      <div className="exm-p-dicon">
                        <Clock className="w-[18px] h-[18px]" />
                      </div>
                      <div>
                        <div className="exm-p-dlabel">Time</div>
                        <div className="exm-p-dvalue">{timeStr || "TBA"}</div>
                      </div>
                    </div>
                    <div className="exm-p-detail">
                      <div className="exm-p-dicon">
                        <Users className="w-[18px] h-[18px]" />
                      </div>
                      <div>
                        <div className="exm-p-dlabel">Section</div>
                        <div className="exm-p-dvalue">{sectionLabel}</div>
                      </div>
                    </div>
                    <div className="exm-p-detail">
                      <div className="exm-p-dicon">
                        <DoorOpen className="w-[18px] h-[18px]" />
                      </div>
                      <div>
                        <div className="exm-p-dlabel">Rooms</div>
                        <div className="exm-p-dvalue">
                          {rooms.length} ({totalSeats} seats)
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="exm-p-card exm-p-pad" aria-label="Seat plan details">
                  <h3 className="exm-p-h2">Seat Plan Details</h3>
                  <div className="exm-p-rooms" role="group" aria-label="Choose exam room">
                    {rooms.map((r, idx) => {
                      const active = idx === selectedRoomIdx;
                      return (
                        <button
                          key={`${r.room}-${idx}`}
                          type="button"
                          className="exm-p-roomchip"
                          aria-pressed={active}
                          onClick={() => setSelectedRoomIdx(idx)}
                        >
                          <span>
                            <span className="tick">✓ </span>
                            {r.room.replace(/^room\s+/i, "")}
                          </span>
                          <small>{r.seats ? `${r.seats} seats` : "Room"}</small>
                        </button>
                      );
                    })}
                  </div>

                  <div className="exm-p-legend">
                    <span>
                      <i className="sw-mine" />
                      Your section
                    </span>
                    <span>
                      <i className="sw-other" />
                      Other sections
                    </span>
                  </div>

                  <div className="exm-p-actions">
                    <button type="button" className="exm-p-sharebtn" onClick={handleShareSummary}>
                      {copied ? (
                        <Check className="w-[18px] h-[18px]" />
                      ) : (
                        <Share2 className="w-[18px] h-[18px]" />
                      )}
                      <span>{copied ? "Seat summary copied" : "Share seat summary"}</span>
                    </button>
                  </div>

                  {approvedBy && (
                    <div className="exm-p-approved">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Approved by {approvedBy}</span>
                    </div>
                  )}
                </section>
              </div>

              {/* Right Interactive 3D / Columns Stage */}
              {viewTab === "columns" ? (
                renderColumnsView(activeRoom)
              ) : (
                <ExamRoom3DViewer
                  room={activeRoom}
                  tab={viewTab}
                  onTabChange={setViewTab}
                  courseName={item.courseName || item.courseCode || "Exam Seat Plan"}
                  courseCode={item.courseCode || undefined}
                  sectionLabel={sectionLabel}
                  teacherCode={showTeacher && teacherCode ? teacherCode : undefined}
                  dateStr={dateStr ? `${item.day ? `${item.day}, ` : ""}${dateStr}` : undefined}
                  timeStr={timeStr || undefined}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
