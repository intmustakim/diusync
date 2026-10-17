import type { ClassEntry } from "./types";
import { formatTime, timeToMinutes } from "./normalize";
import { DAY_STYLE } from "./poster";
import {
  cleanExamDate,
  parseExamDateTimestamp,
  formatExamDisplayDate,
  getDayFromDate,
  getExamSlots,
  type ExamDateColumn,
  type ExamSlot,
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

function drawClockIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const r = size / 2;
  const cx = x + r;
  const cy = y + r;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Clock hands
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - r * 0.55);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.45, cy);
  ctx.stroke();
  ctx.restore();
}

function drawCalendarIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Outer frame
  roundRect(ctx, x, y + 2, size, size - 2, 3);
  ctx.stroke();
  // Header divider
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x + size, y + 6);
  ctx.stroke();
  // 2 Top pegs
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + 4, y + 3);
  ctx.moveTo(x + size - 4, y);
  ctx.lineTo(x + size - 4, y + 3);
  ctx.stroke();
  ctx.restore();
}

function drawMapPinIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.75;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const r = size * 0.36;
  const cx = x + size / 2;
  const cy = y + r + 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 0.2, true);
  ctx.lineTo(cx, y + size);
  ctx.closePath();
  ctx.stroke();
  // Inner dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function truncate(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (!text) return "";
  if (ctx.measureText(text).width <= maxWidth) return text;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (ctx.measureText(text.slice(0, mid) + "…").width <= maxWidth) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return text.slice(0, Math.max(0, low - 1)) + "…";
}

function wrapTwoLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  if (!text) return [];
  if (ctx.measureText(text).width <= maxWidth) return [text];

  const words = text.split(" ");
  let line1 = "";
  let i = 0;
  for (; i < words.length; i++) {
    const testLine = line1 + words[i] + " ";
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      break;
    }
    line1 = testLine;
  }

  const remainder = words.slice(i).join(" ");
  if (!remainder) return [line1.trim()];

  return [line1.trim(), truncate(ctx, remainder, maxWidth)];
}

function spaced(text: string): string {
  return text.split("").join("\u2009");
}

/**
 * Ultra-premium High-definition Canvas routine poster for Examination Schedules.
 * Matches DIUSync's dark glassmorphic signature design system with luminous
 * color-coded date headers, frosted top cards, and crisp multi-line exam cells.
 */
export async function renderExamRoutinePoster(
  input: ExamPosterInput,
): Promise<HTMLCanvasElement> {
  const pad = 48;
  const headerHeight = 318;
  const gridHeaderHeight = 90;
  const rowHeight = 152;
  const footerHeight = 190;
  const timeWidth = 200;
  const gap = 12;

  // Derive unique date columns sorted chronologically
  const dateMap = new Map<string, { date: string; day: string }>();

  if (input.allDates && input.allDates.length > 0) {
    for (const d of input.allDates) {
      const cleanD = cleanExamDate(d);
      if (cleanD && !dateMap.has(cleanD)) {
        const matching = input.classes.find((c) => cleanExamDate(c.date) === cleanD);
        const computedDay = matching?.day ? String(matching.day) : getDayFromDate(cleanD);
        dateMap.set(cleanD, {
          date: cleanD,
          day: computedDay,
        });
      }
    }
  }

  for (const entry of input.classes) {
    const d = cleanExamDate(entry.date || (entry as any).raw?.date);
    if (d && !dateMap.has(d)) {
      const computedDay = entry.day ? String(entry.day) : getDayFromDate(d);
      dateMap.set(d, {
        date: d,
        day: computedDay,
      });
    }
  }

  if (dateMap.size === 0) {
    for (const entry of input.classes) {
      const d = String(entry.day);
      if (!dateMap.has(d)) {
        dateMap.set(d, { date: d, day: d });
      }
    }
  }

  const dateColumns: ExamDateColumn[] = [...dateMap.values()]
    .map((item) => {
      const ts = parseExamDateTimestamp(item.date);
      return {
        key: item.date,
        date: item.date,
        day: item.day,
        dayShort: item.day.slice(0, 3).toUpperCase(),
        formattedDate: formatExamDisplayDate(item.date),
        timestamp: ts,
      };
    })
    .sort((a, b) => a.timestamp - b.timestamp);

  const slots = getExamSlots(input.classes);
  const rows = Math.max(slots.length, 1);
  const numCols = Math.max(dateColumns.length, 1);

  // Dynamic canvas sizing
  const width = Math.max(2200, pad * 2 + 32 + timeWidth + gap + numCols * (260 + gap));
  const height = headerHeight + gridHeaderHeight + rowHeight * rows + footerHeight + 60;

  // iOS Safari memory protection
  let scale = 3;
  const maxArea = 16000000;
  if (width * scale * height * scale > maxArea) {
    scale = Math.floor(Math.sqrt(maxArea / (width * height)) * 10) / 10;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not acquire 2D canvas context");
  ctx.scale(scale, scale);
  ctx.textBaseline = "alphabetic";

  // Palette tokens
  const blue = "#3b82f6";
  const borderCol = "rgba(255, 255, 255, 0.12)";
  const muted = "#94a3b8";

  // Load custom logo if present
  let loadedLogo: HTMLImageElement | null = null;
  if (input.logoUrl) {
    try {
      loadedLogo = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = input.logoUrl!;
      });
    } catch {
      loadedLogo = null;
    }
  }

  // ------------------------------------------------------------- Background (Rich Modern Dark Gradient)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#020617");    // Slate 950
  bg.addColorStop(0.5, "#0f172a");  // Slate 900
  bg.addColorStop(1, "#1e1b4b");    // Deep indigo
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative ambient glow spots
  const glow1 = ctx.createRadialGradient(width - 200, 200, 0, width - 200, 200, 800);
  glow1.addColorStop(0, "rgba(59, 130, 246, 0.15)");
  glow1.addColorStop(1, "transparent");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(250, 150, 0, 250, 150, 500);
  glow2.addColorStop(0, "rgba(245, 158, 11, 0.10)");
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // ----------------------------------------------------------------- Header
  // Logo Icon
  if (loadedLogo) {
    ctx.drawImage(loadedLogo, pad, 40, 52, 52);
  } else {
    ctx.fillStyle = "#f59e0b";
    roundRect(ctx, pad, 40, 52, 52, 16);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 28px Inter, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("D", pad + 26, 76);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 36px Inter, Helvetica, sans-serif";
  ctx.fillText(input.university, pad + 68, 62);

  ctx.fillStyle = "#60a5fa";
  ctx.font = "700 16px Inter, Helvetica, sans-serif";
  ctx.fillText(spaced(input.department.toUpperCase()), pad + 68, 88);

  // Big Title: "Exam Routine" with electric glow gradient
  ctx.font = "900 66px Inter, Helvetica, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Exam ", pad, 200);
  const examWordWidth = ctx.measureText("Exam ").width;

  const gradientText = ctx.createLinearGradient(pad + examWordWidth, 0, pad + examWordWidth + 300, 0);
  gradientText.addColorStop(0, "#38bdf8"); // Sky cyan
  gradientText.addColorStop(0.5, "#6366f1"); // Indigo
  gradientText.addColorStop(1, "#a855f7"); // Purple
  ctx.fillStyle = gradientText;
  ctx.fillText("Routine", pad + examWordWidth, 200);

  ctx.fillStyle = muted;
  ctx.font = "600 22px Inter, Helvetica, sans-serif";
  ctx.fillText(
    input.examTerm ? `${input.examTerm} • ${input.department}` : `Department of ${input.department}`,
    pad,
    234,
  );

  // Top Right Info Cards (Frosted glass container with Lucide icons)
  const cards: [string, string][] = [
    ["Section", input.section && input.section.toUpperCase() !== "ALL" ? input.section : "ALL"],
    ["Batch", input.batch],
    ["Schedule", input.examTerm || "Midterm"],
    ["Effective From", dateColumns[0]?.date || input.effectiveFrom || input.semester || "—"],
  ];

  const cardWidth = 240;
  const totalWidth = cards.length * cardWidth;
  const startX = width - pad - totalWidth;

  // Soft glowing shadow for top info bar
  ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "rgba(15, 23, 42, 0.6)"; // Translucent dark
  roundRect(ctx, startX, 118, totalWidth, 108, 28);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1;
  roundRect(ctx, startX, 118, totalWidth, 108, 24);
  ctx.stroke();

  let currentX = startX;
  for (let i = 0; i < cards.length; i++) {
    const [label, value] = cards[i];

    if (i > 0) {
      ctx.fillStyle = borderCol;
      ctx.fillRect(currentX, 118 + 24, 1, 108 - 48);
    }

    // Icon container
    ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
    roundRect(ctx, currentX + 24, 142, 52, 52, 14);
    ctx.fill();

    // Draw vector icon
    ctx.save();
    ctx.translate(currentX + 24 + 11.6, 142 + 11.6);
    ctx.scale(1.2, 1.2);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let iconPath = new Path2D("M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z");
    if (label === "Section" || label === "Batch") {
      iconPath = new Path2D("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75");
    } else if (label === "Schedule") {
      iconPath = new Path2D("M12 8v4l3 3 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z");
    }
    ctx.stroke(iconPath);
    ctx.restore();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px Inter, Helvetica, sans-serif";
    ctx.fillText(label, currentX + 92, 160);

    ctx.fillStyle = "#f8fafc";
    ctx.font = value.length > 15 ? "700 15px Inter, Helvetica, sans-serif" : "800 19px Inter, Helvetica, sans-serif";
    ctx.fillText(truncate(ctx, value, cardWidth - 100), currentX + 92, 186);

    currentX += cardWidth;
  }

  // Semester badge on right
  if (input.semester) {
    ctx.textAlign = "right";
    ctx.fillStyle = muted;
    ctx.font = "700 15px Inter, Helvetica, sans-serif";
    ctx.textAlign = "left";
  }

  // ------------------------------------------------------------- Table Grid
  const gridX = pad;
  const gridWidth = width - pad * 2;
  const gridInset = 16;
  const innerX = gridX + gridInset;
  const gridInnerWidth = gridWidth - gridInset * 2;
  const actualColWidth = (gridInnerWidth - timeWidth - gap * numCols) / numCols;
  const tableTotalHeight = gridHeaderHeight + rowHeight * rows + 16;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#090d14";
  roundRect(ctx, gridX, headerHeight - 16, gridWidth, tableTotalHeight, 28);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  roundRect(ctx, gridX, headerHeight - 16, gridWidth, tableTotalHeight, 28);
  ctx.stroke();

  let y = headerHeight;

  // 1. Column Headers (Time + Each Date with Day & Date)
  // Time Slot Header (Top Left)
  ctx.fillStyle = "#131924";
  roundRect(ctx, innerX, y, timeWidth, gridHeaderHeight - 12, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  roundRect(ctx, innerX, y, timeWidth, gridHeaderHeight - 12, 18);
  ctx.stroke();

  ctx.font = "800 17px Inter, Helvetica, sans-serif";
  const timeTextW = ctx.measureText("Time").width;
  const clockIconSize = 16;
  const clockGap = 8;
  const timeTotalW = clockIconSize + clockGap + timeTextW;
  const timeStartX = innerX + (timeWidth - timeTotalW) / 2;
  drawClockIcon(ctx, timeStartX, y + 21, clockIconSize, "#38bdf8");
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Time", timeStartX + clockIconSize + clockGap, y + 35);

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 11.5px Inter, Helvetica, sans-serif";
  ctx.fillText("SLOT", innerX + timeWidth / 2, y + 57);
  ctx.textAlign = "left";

  // Date column headers (Solid pastel pills matching user screenshot)
  for (let i = 0; i < dateColumns.length; i++) {
    const col = dateColumns[i];
    const colX = innerX + timeWidth + gap + i * (actualColWidth + gap);
    const style = DAY_STYLE[col.day] || {
      bg: "#dcf1fb",
      text: "#0e7490",
      bar: "#2aa3d0",
    };

    // Solid pastel pill background
    ctx.fillStyle = style.bg;
    roundRect(ctx, colX, y, actualColWidth, gridHeaderHeight - 12, 18);
    ctx.fill();

    // Line 1: Calendar icon + Day Name
    ctx.font = "800 17px Inter, Helvetica, sans-serif";
    const dayW = ctx.measureText(col.day).width;
    const calIconSize = 15;
    const calGap = 7;
    const dayTotalW = calIconSize + calGap + dayW;
    const dayStartX = colX + (actualColWidth - dayTotalW) / 2;

    drawCalendarIcon(ctx, dayStartX, y + 21, calIconSize, style.text);
    ctx.fillStyle = style.text;
    ctx.fillText(col.day, dayStartX + calIconSize + calGap, y + 34);

    // Line 2: Exact Exam Date centered below in style.text with extra bold font
    ctx.textAlign = "center";
    ctx.fillStyle = style.text;
    ctx.font = "900 19px Inter, Helvetica, sans-serif";
    ctx.fillText(col.date, colX + actualColWidth / 2, y + 60);
    ctx.textAlign = "left";
  }

  y += gridHeaderHeight;

  if (slots.length === 0) {
    ctx.fillStyle = muted;
    ctx.font = "500 20px Inter, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("No exams scheduled for this batch.", width / 2, y + 60);
    ctx.textAlign = "left";
  }

  // 2. Data Rows
  for (const slot of slots) {
    const cellHeight = rowHeight - 12;

    // Time cell (dark card #131924)
    ctx.fillStyle = "#131924";
    roundRect(ctx, innerX, y, timeWidth, cellHeight, 16);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    roundRect(ctx, innerX, y, timeWidth, cellHeight, 16);
    ctx.stroke();

    const [t1, t2] = slot.label.split(" - ");
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px Inter, Helvetica, sans-serif";
    ctx.fillText(t1 || "", innerX + timeWidth / 2, y + cellHeight / 2 - 16);

    ctx.fillStyle = "#64748b";
    ctx.font = "600 11.5px Inter, Helvetica, sans-serif";
    ctx.fillText("to", innerX + timeWidth / 2, y + cellHeight / 2 + 2);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px Inter, Helvetica, sans-serif";
    ctx.fillText(t2 || "", innerX + timeWidth / 2, y + cellHeight / 2 + 21);
    ctx.textAlign = "left";

    // Date cells
    for (let i = 0; i < dateColumns.length; i++) {
      const col = dateColumns[i];
      const colX = innerX + timeWidth + gap + i * (actualColWidth + gap);
      const style = DAY_STYLE[col.day] || {
        bg: "#dcf1fb",
        text: "#0e7490",
        bar: "#2aa3d0",
      };

      const cleanColDate = cleanExamDate(col.date);
      const entries = input.classes.filter((c) => {
        const entryDate = cleanExamDate(c.date || (c as any).raw?.date);
        const dateMatches = entryDate && cleanColDate ? entryDate === cleanColDate : String(c.day) === col.day;
        if (!dateMatches) return false;

        const sStart = timeToMinutes(c.startTime);
        const sEnd = timeToMinutes(c.endTime);
        return sStart === slot.minStart && sEnd === slot.minEnd;
      });

      if (entries.length === 0) {
        // Empty cell
        ctx.fillStyle = "#131924";
        roundRect(ctx, colX, y, actualColWidth, cellHeight, 16);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
        ctx.lineWidth = 1;
        roundRect(ctx, colX, y, actualColWidth, cellHeight, 16);
        ctx.stroke();

        ctx.fillStyle = "#334155";
        ctx.font = "600 18px Inter, Helvetica, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("—", colX + actualColWidth / 2, y + cellHeight / 2 + 6);
        ctx.textAlign = "left";
      } else {
        // Active exam cell
        ctx.fillStyle = "#131924";
        roundRect(ctx, colX, y, actualColWidth, cellHeight, 16);
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = 1;
        roundRect(ctx, colX, y, actualColWidth, cellHeight, 16);
        ctx.stroke();

        // Accent left bar
        ctx.fillStyle = style.bar;
        roundRect(ctx, colX + 8, y + 14, 5, cellHeight - 28, 2.5);
        ctx.fill();

        const textX = colX + 22;
        const textWidth = actualColWidth - 32;

        // Line 1: Course Code in style.bar (cyan/pink/gold accent color)
        ctx.fillStyle = style.bar;
        ctx.font = "900 17px Inter, Helvetica, sans-serif";
        const allCodes = entries.map((e) => e.courseCode || "EXAM").join(" / ");
        ctx.fillText(truncate(ctx, allCodes, textWidth), textX, y + 36);

        // Major Pill if present
        const majors = entries.map((e) => e.major ? `[${e.major}]` : null).filter(Boolean).join(" ");
        if (majors) {
          ctx.fillStyle = "#f59e0b";
          ctx.font = "800 12px Inter, Helvetica, sans-serif";
          ctx.fillText(truncate(ctx, majors, textWidth), textX, y + 52);
        }

        // Line 2: Course Name in bold white (#ffffff)
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 13.5px Inter, Helvetica, sans-serif";
        const allNames = entries.map((e) => e.courseName || "").filter(Boolean).join(" / ");
        let nameY = majors ? y + 70 : y + 56;
        if (allNames) {
          const lines = wrapTwoLines(ctx, allNames, textWidth);
          for (let lIdx = 0; lIdx < Math.min(lines.length, 2); lIdx++) {
            ctx.fillText(lines[lIdx], textX, nameY);
            nameY += 17;
          }
        }

        // Line 3: Location / Room & Batch at bottom of cell
        const pinY = y + cellHeight - 22;
        drawMapPinIcon(ctx, textX, pinY - 11, 13, "#38bdf8");

        const rawRoom = entries.map((e) => e.rawRoom || e.room).filter(Boolean).join(" / ") || "Exam Hall";
        ctx.fillStyle = "#38bdf8";
        ctx.font = "800 12.5px Inter, Helvetica, sans-serif";
        ctx.fillText(rawRoom, textX + 17, pinY);

        const roomW = ctx.measureText(rawRoom).width;
        const batchVal = entries.map((e) => e.batch).filter(Boolean)[0] || input.batch;
        if (batchVal) {
          ctx.fillStyle = "#64748b";
          ctx.font = "600 12.5px Inter, Helvetica, sans-serif";
          ctx.fillText(` • Batch ${batchVal}`, textX + 17 + roomW, pinY);
        }
      }
    }

    y += rowHeight;
  }

  // ------------------------------------------------------------- Footer
  const footerY = height - footerHeight + 20;

  ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "rgba(15, 23, 42, 0.6)"; // Translucent dark
  roundRect(ctx, pad, footerY, width - pad * 2, 96, 28);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1;
  roundRect(ctx, pad, footerY, width - pad * 2, 96, 28);
  ctx.stroke();

  // Info Icon
  ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
  roundRect(ctx, pad + 24, footerY + 24, 48, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  ctx.font = "800 24px Inter, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("i", pad + 48, footerY + 56);
  ctx.textAlign = "left";

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px Inter, Helvetica, sans-serif";
  ctx.fillText(
    truncate(ctx, input.notice || "Official examination routine", width - pad * 2 - 460),
    pad + 92,
    footerY + 48,
  );

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 15px Inter, Helvetica, sans-serif";
  ctx.fillText(
    `Batch ${input.batch} · Section ${input.section || "ALL"}${input.semester ? ` · ${input.semester}` : ""}${input.examTerm ? ` · ${input.examTerm}` : ""}`,
    pad + 92,
    footerY + 74,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 24px Inter, Helvetica, sans-serif";
  ctx.fillText(input.university, width - pad - 24, footerY + 44);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 13px Inter, Helvetica, sans-serif";
  ctx.fillText(spaced(input.department.toUpperCase()), width - pad - 24, footerY + 70);

  // Algorithmic Engine Watermark
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.font = "800 11px Courier New, monospace";
  ctx.fillText("POWERED BY ALGORITHMIC ENGINE · DETERMINISTIC CORE V3.0", width - pad - 24, footerY + 84);
  ctx.textAlign = "left";

  // Stylized 3D Split-Gradient DIUSYNC.COM Watermark in Center
  const credit = input.creditText || "DIUSYNC.COM";
  ctx.save();
  const centerY = footerY + 48;
  const centerX = width / 2;
  const py = centerY + 12;

  ctx.font = "italic 900 36px Inter, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  // Split gradient
  const grad = ctx.createLinearGradient(0, py - 26, 0, py);
  grad.addColorStop(0, "#52f1f4");
  grad.addColorStop(0.53, "#52f1f4");
  grad.addColorStop(0.53, "#3389b7");
  grad.addColorStop(1, "#3389b7");

  // Outer white stroke
  ctx.lineWidth = 16;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText(credit, centerX, py + 5);
  ctx.strokeText(credit, centerX, py);

  // Dark 3D extrusion
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#1a103c";
  ctx.strokeText(credit, centerX, py + 5);
  ctx.fillStyle = "#1a103c";
  ctx.fillText(credit, centerX, py + 5);

  // Dark Outline
  ctx.strokeText(credit, centerX, py);

  // Gradient fill
  ctx.fillStyle = grad;
  ctx.fillText(credit, centerX, py);

  ctx.restore();

  return canvas;
}
