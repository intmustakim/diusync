import type { ClassEntry } from "./types";
import { formatTime } from "./normalize";
import {
  cleanExamDate,
  parseExamDateTimestamp,
  getDayFromDate,
} from "@/components/routine/ExamRoutineGrid";

export interface ExamPosterInput {
  classes: ClassEntry[];
  batch: string;
  section: string;
  semester: string;
  university: string;
  department: string;
  motto: string;
  notice: string;
  effectiveFrom?: string;
  examTerm?: string;
  creditText?: string;
  logoUrl?: string;
  allDates?: string[];
  theme?: "dark" | "light" | string;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawHeaderCalendarIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  roundRect(ctx, x, y + 2, 16, 14, 2.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + 4, y + 3);
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + 12, y + 3);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x + 16, y + 6);
  ctx.stroke();
  ctx.restore();
}

function drawHeaderClockIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.arc(x + 8, y + 8, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 4);
  ctx.lineTo(x + 8, y + 8);
  ctx.lineTo(x + 11.5, y + 8);
  ctx.stroke();
  ctx.restore();
}

function drawHeaderBookIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  // Left page
  ctx.moveTo(x + 8, y + 4);
  ctx.lineTo(x + 2, y + 3);
  ctx.lineTo(x + 2, y + 13);
  ctx.lineTo(x + 8, y + 14);
  // Right page
  ctx.lineTo(x + 14, y + 13);
  ctx.lineTo(x + 14, y + 3);
  ctx.lineTo(x + 8, y + 4);
  // Spine
  ctx.lineTo(x + 8, y + 14);
  ctx.stroke();
  ctx.restore();
}

function drawHeaderDoorIcon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  roundRect(ctx, x + 2, y + 1, 12, 14, 1.5);
  ctx.stroke();
  // Door knob
  ctx.beginPath();
  ctx.arc(x + 10.5, y + 8, 1, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
}

function drawRowCalendarIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 22,
  color = "#0b57d0"
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  roundRect(ctx, x, y + 3, size, size - 3, 3.5);
  ctx.stroke();
  // Header bar
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + size, y + 8);
  ctx.stroke();
  // Pegs
  ctx.beginPath();
  ctx.moveTo(x + 5, y);
  ctx.lineTo(x + 5, y + 4);
  ctx.moveTo(x + size - 5, y);
  ctx.lineTo(x + size - 5, y + 4);
  ctx.stroke();
  // Mini grid dots/squares
  ctx.fillStyle = color;
  ctx.fillRect(x + 4.5, y + 11, 2.5, 2);
  ctx.fillRect(x + 9.5, y + 11, 2.5, 2);
  ctx.fillRect(x + 14.5, y + 11, 2.5, 2);
  ctx.fillRect(x + 4.5, y + 15, 2.5, 2);
  ctx.fillRect(x + 9.5, y + 15, 2.5, 2);
  ctx.fillRect(x + 14.5, y + 15, 2.5, 2);
  ctx.restore();
}

function drawInfoIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 18,
  color = "#0b57d0"
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const r = size / 2;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + r, y + r - 3.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + r, y + r - 1);
  ctx.lineTo(x + r, y + r + 4);
  ctx.stroke();
  ctx.restore();
}

function drawDiuShieldFallback(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 56,
  isDark = false
) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const w = size;
  const h = size;

  // Blue Shield
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w, h * 0.2);
  ctx.lineTo(w * 0.85, h * 0.7);
  ctx.lineTo(w * 0.5, h);
  ctx.lineTo(w * 0.15, h * 0.7);
  ctx.lineTo(0, h * 0.2);
  ctx.closePath();
  ctx.fillStyle = isDark ? "#1d4ed8" : "#004ac6";
  ctx.fill();

  // Golden outline
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // White text "DIU"
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DIU", w * 0.5, h * 0.48);

  ctx.restore();
}

/**
 * Full-image diagonal watermark across the entire canvas:
 * Just "DIUSYNC.COM" repeated diagonally.
 */
function drawFullCanvasWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  watermarkColor: string
) {
  ctx.save();
  ctx.rotate((-22 * Math.PI) / 180);

  ctx.fillStyle = watermarkColor;
  ctx.font = "bold 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const text = "DIUSYNC.COM";
  const stepX = 220;
  const stepY = 95;

  const startX = -width * 0.8;
  const endX = width * 1.8;
  const startY = -height * 0.8;
  const endY = height * 1.8;

  let rowIdx = 0;
  for (let y = startY; y < endY; y += stepY) {
    const offsetX = rowIdx % 2 === 0 ? 0 : stepX / 2;
    for (let x = startX; x < endX; x += stepX) {
      ctx.fillText(text, x + offsetX, y);
    }
    rowIdx++;
  }

  ctx.restore();
}

interface FormattedExamRow {
  dateStr: string;
  dayStr: string;
  slotName: string;
  timeStr: string;
  courseCode: string;
  courseTitleLines: string[];
  roomLines: string[];
  timestamp: number;
}

/**
 * Splits course titles into clean double lines without overflowing into room column.
 */
function wrapCourseTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  maxWidth: number
): string[] {
  if (!title || !title.trim()) return [];
  const raw = title.trim();

  // Check if fits in one line
  if (ctx.measureText(raw).width <= maxWidth) {
    return [raw];
  }

  const words = raw.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
      }
      current = w;
    }
  }
  if (current) {
    lines.push(current);
  }

  // Handle slash separators (e.g. "Math-I: Calculus & Geometry/ Mathematics I")
  const refinedLines: string[] = [];
  for (const line of lines) {
    if (ctx.measureText(line).width > maxWidth && line.includes("/")) {
      const parts = line.split(/(?<=\/)/);
      let curPart = "";
      for (const p of parts) {
        const testP = curPart ? `${curPart} ${p.trim()}` : p.trim();
        if (ctx.measureText(testP).width <= maxWidth) {
          curPart = testP;
        } else {
          if (curPart) refinedLines.push(curPart);
          curPart = p.trim();
        }
      }
      if (curPart) refinedLines.push(curPart);
    } else {
      refinedLines.push(line);
    }
  }

  return refinedLines;
}

function formatRoomLines(
  ctx: CanvasRenderingContext2D,
  rawRoom: any,
  rawRoomsArray: any[] | undefined,
  maxWidth: number
): string[] {
  let roomParts: string[] = [];

  if (Array.isArray(rawRoomsArray) && rawRoomsArray.length > 0) {
    roomParts = rawRoomsArray.map((r: any) => {
      const name = String(r.room || "").trim();
      return r.seats ? `${name} (${r.seats})` : name;
    });
  } else if (typeof rawRoom === "string" && rawRoom.trim()) {
    roomParts = rawRoom.split(/[,•\n]+/).map((s) => s.trim()).filter(Boolean);
  }

  if (roomParts.length === 0) {
    return ["Check Seat Plan"];
  }

  const lines: string[] = [];
  let currentLine = "";

  for (let i = 0; i < roomParts.length; i++) {
    const part = roomParts[i];
    const testLine = currentLine ? `${currentLine}, ${part}` : part;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(`${currentLine},`);
      }
      currentLine = part;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Ultra-crisp, high-definition official canvas routine poster for examinations.
 * Supports dynamic Light and Dark mode theme matching with highest UX contrast:
 * - Top Left: Logo + University Name & Department
 * - Top Right: Routine Title & Semester
 * - Center: Batch & Section Capsule Divider
 * - Table: Royal blue / Navy header, big bold exam times, wrapped double-line course titles
 * - Full-Image Watermark ("DIUSYNC.COM") & high-visibility copyright footer
 */
export async function renderExamRoutinePoster(
  input: ExamPosterInput,
): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  // Detect Light vs Dark Theme
  const isDark =
    input.theme === "dark" ||
    (input.theme !== "light" &&
      typeof document !== "undefined" &&
      (document.documentElement.classList.contains("dark") ||
        document.documentElement.getAttribute("data-theme") === "dark"));

  const colors = isDark
    ? {
        canvasBg: "#0b0f19",
        tableBg: "#111827",
        tableBorder: "#1f2937",
        tableHeaderBg: "#1e3a8a",
        tableDivider: "#1f2937",
        textPrimary: "#f8fafc",
        textSecondary: "#94a3b8",
        semesterText: "#38bdf8",
        badgeBg: "#1d4ed8",
        badgeText: "#ffffff",
        badgeLines: "#3b82f6",
        calendarIcon: "#38bdf8",
        slotPillBg: "rgba(37, 99, 235, 0.25)",
        slotPillBorder: "rgba(59, 130, 246, 0.4)",
        slotPillText: "#93c5fd",
        examTime: "#f8fafc",
        courseCode: "#f8fafc",
        courseTitle: "#cbd5e1",
        roomText: "#e2e8f0",
        noticeBg: "rgba(30, 58, 138, 0.25)",
        noticeBorder: "rgba(59, 130, 246, 0.35)",
        noticeText: "#93c5fd",
        noticeIcon: "#38bdf8",
        copyrightText: "#94a3b8",
        watermark: "rgba(96, 165, 250, 0.045)",
        textMuted: "#64748b",
      }
    : {
        canvasBg: "#ffffff",
        tableBg: "#ffffff",
        tableBorder: "#cbd5e1",
        tableHeaderBg: "#004ac6",
        tableDivider: "#e2e8f0",
        textPrimary: "#0f172a",
        textSecondary: "#475569",
        semesterText: "#0b57d0",
        badgeBg: "#0b57d0",
        badgeText: "#ffffff",
        badgeLines: "#0b57d0",
        calendarIcon: "#0b57d0",
        slotPillBg: "#e0ecff",
        slotPillBorder: "transparent",
        slotPillText: "#1d4ed8",
        examTime: "#0f172a",
        courseCode: "#0f172a",
        courseTitle: "#475569",
        roomText: "#1e293b",
        noticeBg: "#f0f7ff",
        noticeBorder: "#dbeafe",
        noticeText: "#1e3a8a",
        noticeIcon: "#0b57d0",
        copyrightText: "#334155",
        watermark: "rgba(11, 87, 208, 0.045)",
        textMuted: "#64748b",
      };

  const width = 1180;
  const padX = 38;
  const tableX = padX;
  const tableWidth = width - padX * 2; // 1104px

  // Column width breakdown (Total: 1104px)
  const col1Width = 230; // DATE
  const col2Width = 250; // TIME (SLOT)
  const col3Width = 330; // COURSE
  const col4Width = 294; // ROOM NO.

  // Load official PWA app logo for both light and dark mode
  let loadedLogo: HTMLImageElement | null = null;
  const pwaLogoCandidates = ["/icon-512x512.png", "/icon-192x192.png", "/logo.png"];
  for (const src of pwaLogoCandidates) {
    try {
      loadedLogo = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
      if (loadedLogo && loadedLogo.naturalWidth > 0) break;
    } catch {
      loadedLogo = null;
    }
  }

  // Pre-calculate measurement context
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) throw new Error("Canvas context initialization failed");
  mCtx.font = "500 13.5px sans-serif";

  // Parse and process all exam entries
  const monthsFull = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const daysFull = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const extractedRows: FormattedExamRow[] = [];
  for (const c of input.classes) {
    const rawDate = c.date || (c as any).raw?.date;
    const ts = parseExamDateTimestamp(rawDate);

    let dateStr = "TBA";
    let dayStr = "—";
    if (ts > 0) {
      const d = new Date(ts);
      dateStr = `${d.getDate()} ${monthsFull[d.getMonth()]} ${d.getFullYear()}`;
      dayStr = daysFull[d.getDay()];
    } else if (rawDate) {
      dateStr = String(rawDate);
      dayStr = c.day ? String(c.day) : getDayFromDate(dateStr);
    }

    // Slot
    let slot = (c as any).slot || (c as any).raw?.slot || (c as any).raw?.slotName;
    let slotName = "Slot A";
    if (slot) {
      const s = String(slot).trim();
      if (/^slot\s+/i.test(s)) {
        slotName = s;
      } else {
        slotName = `Slot ${s.toUpperCase()}`;
      }
    }

    // Time
    let timeStr = "";
    if (c.startTime && c.endTime) {
      timeStr = `(${formatTime(c.startTime)} – ${formatTime(c.endTime)})`;
    } else if ((c as any).raw?.slotTime) {
      timeStr = `(${(c as any).raw.slotTime})`;
    } else {
      timeStr = "(Check Notice)";
    }

    // Course
    const courseCode = c.courseCode || (c as any).raw?.code || "COURSE";
    const courseTitle = c.courseName || (c as any).raw?.title || "";
    const courseTitleLines = wrapCourseTitle(mCtx, courseTitle, col3Width - 36);

    // Rooms
    const rawRoomsArray = (c as any).raw?.rooms;
    const roomLines = formatRoomLines(mCtx, c.room, rawRoomsArray, col4Width - 44);

    extractedRows.push({
      dateStr,
      dayStr,
      slotName,
      timeStr,
      courseCode,
      courseTitleLines,
      roomLines,
      timestamp: ts,
    });
  }

  // Deduplicate entries by date, slot and courseCode
  const rowMap = new Map<string, FormattedExamRow>();
  for (const row of extractedRows) {
    const key = `${row.dateStr}|${row.slotName}|${row.courseCode}`.toLowerCase();
    if (!rowMap.has(key)) {
      rowMap.set(key, row);
    } else {
      const existing = rowMap.get(key)!;
      for (const r of row.roomLines) {
        if (!existing.roomLines.includes(r)) {
          existing.roomLines.push(r);
        }
      }
    }
  }

  const rows: FormattedExamRow[] = [...rowMap.values()].sort((a, b) => a.timestamp - b.timestamp);

  // Dynamic row heights calculation to accommodate double-line course titles and multi-line rooms
  const headerH = 54;
  const rowHeights: number[] = rows.map((r) => {
    const courseLinesCount = 1 + r.courseTitleLines.length;
    const maxLines = Math.max(r.roomLines.length, courseLinesCount);
    return Math.max(94, 38 + maxLines * 22);
  });

  const totalTableHeight = headerH + rowHeights.reduce((acc, h) => acc + h, 0);

  // Layout positions:
  const tableY = 174;
  const bannerY = tableY + totalTableHeight + 22;
  const bannerH = 44;
  const watermarkY = bannerY + bannerH + 28;
  const height = watermarkY + 28;

  // Render on 2x Retina scale for crystal-clear readability
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not acquire 2D canvas context");

  ctx.scale(scale, scale);
  ctx.textBaseline = "alphabetic";

  // 1. Canvas Background
  ctx.fillStyle = colors.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // 2. Full-Image Watermark ("DIUSYNC.COM")
  drawFullCanvasWatermark(ctx, width, height, colors.watermark);

  // 3. TOP-LEFT: PWA App Logo (Crisp transparent rendering in both light & dark mode)
  const logoSize = 64;
  const logoX = tableX;
  const logoY = 28;
  if (loadedLogo) {
    ctx.drawImage(loadedLogo, logoX, logoY, logoSize, logoSize);
  } else {
    drawDiuShieldFallback(ctx, logoX + logoSize / 2, logoY + logoSize / 2, 56, isDark);
  }

  // 4. TOP-LEFT (Beside Logo): University Name & Department (Orange Box Area)
  const textStartX = logoX + logoSize + 16;
  ctx.textAlign = "left";

  // University Name
  ctx.fillStyle = colors.textPrimary;
  ctx.font = "bold 24px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(input.university || "Daffodil International University", textStartX, 56);

  // Department Subtitle
  ctx.fillStyle = colors.textSecondary;
  ctx.font = "500 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const deptText = input.department?.toLowerCase().startsWith("department")
    ? input.department
    : `Department of ${input.department || "Software Engineering"}`;
  ctx.fillText(deptText, textStartX, 84);

  // 5. TOP-RIGHT: Routine Title & Semester (Red Box Area)
  const rightEdgeX = tableX + tableWidth;
  ctx.textAlign = "right";

  const termName = (input.examTerm || "").toLowerCase().includes("mid") ? "Midterm" : "Final";
  const routineTitle = `${termName} Examination Routine`;
  const semesterStr = input.semester || "Summer 2026";

  // Routine Type
  ctx.fillStyle = colors.textPrimary;
  ctx.font = "bold 20px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(routineTitle, rightEdgeX, 56);

  // Semester Name
  ctx.fillStyle = colors.semesterText;
  ctx.font = "bold 22px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(semesterStr, rightEdgeX, 84);

  // 6. Batch Badge with Ornate Connecting Lines
  const cx = width / 2;
  const hasSection = input.section && input.section.toUpperCase() !== "ALL";
  const badgeText = hasSection
    ? `Batch ${input.batch} • Section ${input.section}`
    : `Batch ${input.batch || "48"}`;

  ctx.font = "bold 19px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const badgeTextWidth = ctx.measureText(badgeText).width;
  const badgeW = Math.max(badgeTextWidth + 48, 160);
  const badgeH = 40;
  const badgeX = cx - badgeW / 2;
  const badgeY = 114;

  // Left line with solid dot
  ctx.strokeStyle = colors.badgeLines;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX + 80, badgeY + badgeH / 2);
  ctx.lineTo(badgeX - 16, badgeY + badgeH / 2);
  ctx.stroke();

  ctx.fillStyle = colors.badgeLines;
  ctx.beginPath();
  ctx.arc(badgeX - 16, badgeY + badgeH / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Right line with solid dot
  ctx.beginPath();
  ctx.arc(badgeX + badgeW + 16, badgeY + badgeH / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(badgeX + badgeW + 16, badgeY + badgeH / 2);
  ctx.lineTo(width - padX - 80, badgeY + badgeH / 2);
  ctx.stroke();

  // Badge capsule
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = colors.badgeBg;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = colors.badgeText;
  ctx.font = "bold 19px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(badgeText, cx, badgeY + 27);

  // 7. Table Outer Box
  roundRect(ctx, tableX, tableY, tableWidth, totalTableHeight, 16);
  ctx.fillStyle = colors.tableBg;
  ctx.fill();
  ctx.strokeStyle = colors.tableBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draw full-canvas watermark across table interior as well
  ctx.save();
  roundRect(ctx, tableX, tableY, tableWidth, totalTableHeight, 16);
  ctx.clip();
  drawFullCanvasWatermark(ctx, width, height, colors.watermark);
  ctx.restore();

  // 8. Table Header Background (Royal Blue / Rich Indigo)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tableX + 16, tableY);
  ctx.lineTo(tableX + tableWidth - 16, tableY);
  ctx.arcTo(tableX + tableWidth, tableY, tableX + tableWidth, tableY + 16, 16);
  ctx.lineTo(tableX + tableWidth, tableY + headerH);
  ctx.lineTo(tableX, tableY + headerH);
  ctx.lineTo(tableX, tableY + 16);
  ctx.arcTo(tableX, tableY, tableX + 16, tableY, 16);
  ctx.closePath();
  ctx.fillStyle = colors.tableHeaderBg;
  ctx.fill();
  ctx.restore();

  // Vertical dividers in header
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tableX + col1Width, tableY + 10);
  ctx.lineTo(tableX + col1Width, tableY + headerH - 10);
  ctx.moveTo(tableX + col1Width + col2Width, tableY + 10);
  ctx.lineTo(tableX + col1Width + col2Width, tableY + headerH - 10);
  ctx.moveTo(tableX + col1Width + col2Width + col3Width, tableY + 10);
  ctx.lineTo(tableX + col1Width + col2Width + col3Width, tableY + headerH - 10);
  ctx.stroke();

  // Header column titles and icons
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  // Col 1: DATE
  drawHeaderCalendarIcon(ctx, tableX + 28, tableY + 18);
  ctx.fillText("DATE", tableX + 52, tableY + 32);

  // Col 2: TIME (SLOT)
  drawHeaderClockIcon(ctx, tableX + col1Width + 28, tableY + 18);
  ctx.fillText("TIME (SLOT)", tableX + col1Width + 52, tableY + 32);

  // Col 3: COURSE
  drawHeaderBookIcon(ctx, tableX + col1Width + col2Width + 28, tableY + 18);
  ctx.fillText("COURSE", tableX + col1Width + col2Width + 52, tableY + 32);

  // Col 4: ROOM NO.
  drawHeaderDoorIcon(ctx, tableX + col1Width + col2Width + col3Width + 28, tableY + 18);
  ctx.fillText("ROOM NO.", tableX + col1Width + col2Width + col3Width + 52, tableY + 32);

  // 9. Table Rows
  let curY = tableY + headerH;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rH = rowHeights[i];
    const centerY = curY + rH / 2;

    // Row divider
    ctx.strokeStyle = colors.tableDivider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, curY);
    ctx.lineTo(tableX + tableWidth, curY);
    ctx.stroke();

    // Subtle vertical column dividers
    ctx.beginPath();
    ctx.moveTo(tableX + col1Width, curY);
    ctx.lineTo(tableX + col1Width, curY + rH);
    ctx.moveTo(tableX + col1Width + col2Width, curY);
    ctx.lineTo(tableX + col1Width + col2Width, curY + rH);
    ctx.moveTo(tableX + col1Width + col2Width + col3Width, curY);
    ctx.lineTo(tableX + col1Width + col2Width + col3Width, curY + rH);
    ctx.stroke();

    // Col 1: Date & Day
    drawRowCalendarIcon(ctx, tableX + 20, centerY - 14, 22, colors.calendarIcon);
    ctx.textAlign = "left";
    ctx.fillStyle = colors.textPrimary;
    ctx.font = "bold 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(row.dateStr, tableX + 52, centerY - 2);

    ctx.fillStyle = colors.textSecondary;
    ctx.font = "500 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(row.dayStr, tableX + 52, centerY + 19);

    // Col 2: Slot Pill & BIG BOLD TIME
    const col2Center = tableX + col1Width + col2Width / 2;

    ctx.font = "bold 13.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const slotTextW = ctx.measureText(row.slotName).width;
    const pillW = Math.max(slotTextW + 30, 84);
    const pillH = 26;
    const pillX = col2Center - pillW / 2;
    const pillY = centerY - 25;

    roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fillStyle = colors.slotPillBg;
    ctx.fill();

    if (colors.slotPillBorder && colors.slotPillBorder !== "transparent") {
      ctx.strokeStyle = colors.slotPillBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = colors.slotPillText;
    ctx.fillText(row.slotName, col2Center, pillY + 18);

    // Exam Time - High visibility bold
    ctx.fillStyle = colors.examTime;
    ctx.font = "bold 16.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(row.timeStr, col2Center, centerY + 20);

    // Col 3: Course Code & Double-Line Course Title
    const col3X = tableX + col1Width + col2Width + 24;
    ctx.textAlign = "left";
    ctx.fillStyle = colors.courseCode;
    ctx.font = "bold 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

    const titleLineCount = row.courseTitleLines.length;
    if (titleLineCount >= 2) {
      // 3 lines total: code + 2 title lines
      const courseStartY = centerY - 18;
      ctx.fillText(row.courseCode, col3X, courseStartY);

      ctx.fillStyle = colors.courseTitle;
      ctx.font = "500 13px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(row.courseTitleLines[0], col3X, courseStartY + 19);
      ctx.fillText(row.courseTitleLines[1], col3X, courseStartY + 37);
    } else if (titleLineCount === 1) {
      // 2 lines total: code + 1 title line
      const courseStartY = centerY - 8;
      ctx.fillText(row.courseCode, col3X, courseStartY);

      ctx.fillStyle = colors.courseTitle;
      ctx.font = "500 13.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(row.courseTitleLines[0], col3X, courseStartY + 21);
    } else {
      // 1 line: code only
      ctx.fillText(row.courseCode, col3X, centerY + 5);
    }

    // Col 4: Room No.
    ctx.fillStyle = colors.roomText;
    ctx.font = "500 13.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const roomLineCount = row.roomLines.length;
    const roomStartY = centerY - (roomLineCount - 1) * 11 + 4;

    for (let rIdx = 0; rIdx < roomLineCount; rIdx++) {
      ctx.fillText(
        row.roomLines[rIdx],
        tableX + col1Width + col2Width + col3Width + 24,
        roomStartY + rIdx * 21
      );
    }

    curY += rH;
  }

  // Fallback empty state if no rows
  if (rows.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = colors.textMuted;
    ctx.font = "500 15px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("No scheduled examinations found for this section.", cx, curY + 40);
  }

  // 10. Bottom Notice Banner
  roundRect(ctx, tableX, bannerY, tableWidth, bannerH, 22);
  ctx.fillStyle = colors.noticeBg;
  ctx.fill();
  ctx.strokeStyle = colors.noticeBorder;
  ctx.lineWidth = 1;
  ctx.stroke();

  const noticeText =
    input.notice?.trim() ||
    "Please follow the university instructions and bring your Admit Card to the examination hall.";

  ctx.font = "500 13.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const noticeTextW = ctx.measureText(noticeText).width;
  const noticeStartX = cx - noticeTextW / 2;

  drawInfoIcon(ctx, noticeStartX - 26, bannerY + 13, 18, colors.noticeIcon);

  ctx.textAlign = "left";
  ctx.fillStyle = colors.noticeText;
  ctx.fillText(noticeText, noticeStartX, bannerY + 27);

  // 11. High-Visibility Copyright & Branding Footer
  ctx.textAlign = "center";
  ctx.fillStyle = colors.copyrightText;
  ctx.font = "600 13.5px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("Generated via DIU Sync  •  diusync.com", cx, watermarkY);

  return canvas;
}
