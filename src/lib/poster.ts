import type { ClassEntry } from "./types";
import { formatTime, timeToMinutes } from "./normalize";

export interface PosterInput {
  classes: ClassEntry[];
  batch: string;
  section: string;
  semester: string;
  university: string;
  department: string;
  motto: string;
  notice: string;
  effectiveFrom?: string;
  /** When set the poster is a teacher routine instead of a section routine. */
  teacher?: string;
  teacherDetails?: {
    name: string;
    designation: string;
    email: string;
    number: string;
    department: string;
  };
  creditText?: string;
}

export const POSTER_DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export const DAY_STYLE: Record<string, { bg: string; text: string; bar: string }> = {
  Saturday: { bg: "#fde7ee", text: "#c2185b", bar: "#e56a92" },
  Sunday: { bg: "#ffedde", text: "#c05621", bar: "#f0913f" },
  Monday: { bg: "#fff5d6", text: "#a16207", bar: "#e0b13c" },
  Tuesday: { bg: "#dff5e6", text: "#1a7f4b", bar: "#34a05f" },
  Wednesday: { bg: "#dcf1fb", text: "#0e7490", bar: "#2aa3d0" },
  Thursday: { bg: "#dfe9fd", text: "#1d4ed8", bar: "#3b6fe0" },
  Friday: { bg: "#ece4fb", text: "#6d28d9", bar: "#8b5cf6" },
};

export interface PosterSlot {
  label: string;
  start: string | null;
  end: string | null;
}

/** Unique time slots present in the routine, ordered by start time. */
export function posterSlots(classes: ClassEntry[]): PosterSlot[] {
  const map = new Map<string, PosterSlot>();
  for (const entry of classes) {
    const minStart = timeToMinutes(entry.startTime);
    const minEnd = timeToMinutes(entry.endTime);
    const key = `${minStart}|${minEnd}`;
    if (!map.has(key)) {
      map.set(key, {
        label: `${shortTime(entry.startTime)} - ${shortTime(entry.endTime)}`,
        start: entry.startTime,
        end: entry.endTime,
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => timeToMinutes(a.start) - timeToMinutes(b.start),
  );
}

export function shortTime(time: string | null | undefined): string {
  const formatted = formatTime(time);
  if (formatted === "—") return "—";
  return formatted.replace(/\s?(AM|PM)$/i, "");
}

export function posterCell(
  classes: ClassEntry[],
  day: string,
  slot: PosterSlot,
): ClassEntry | undefined {
  return posterCells(classes, day, slot)[0];
}

/**
 * Every class in one day/time cell. A section can hold two lab groups
 * (A1 and A2) in the same slot, so a cell can carry more than one class.
 */
export function posterCells(
  classes: ClassEntry[],
  day: string,
  slot: PosterSlot,
): ClassEntry[] {
  const slotMinStart = timeToMinutes(slot.start);
  const slotMinEnd = timeToMinutes(slot.end);
  return classes.filter(
    (entry) =>
      String(entry.day) === day &&
      timeToMinutes(entry.startTime) === slotMinStart &&
      timeToMinutes(entry.endTime) === slotMinEnd,
  );
}

/** "SE 212" or "SE 212 (A1)" when the class belongs to a lab group. */
export function courseLabel(entry: ClassEntry): string {
  let code = entry.courseCode ?? "—";
  if (entry.major) {
    code = `${code} [${entry.major}]`;
  }
  return entry.labSection ? `${code} (${entry.section}${entry.labSection})` : code;
}

/**
 * Draws the routine poster on a canvas — the same layout the site shows on
 * screen — used for both the PNG and PDF downloads.
 */
export async function renderRoutinePoster(input: PosterInput & { logoUrl?: string }): Promise<HTMLCanvasElement> {
  const slots = posterSlots(input.classes);
  let scale = 3;
  const width = 2200;
  const pad = 48;
  const headerHeight = 318;
  const gridHeaderHeight = 78;
  const rowHeight = 144;
  const footerHeight = 190;
  const rows = Math.max(slots.length, 1);
  const height =
    headerHeight + gridHeaderHeight + rowHeight * rows + footerHeight + 60;

  // iOS Safari caps canvas area at ~16.7 megapixels.
  // We cap it safely at 16,000,000 pixels.
  const maxArea = 16000000;
  if (width * scale * height * scale > maxArea) {
    scale = Math.floor(Math.sqrt(maxArea / (width * height)) * 10) / 10;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.scale(scale, scale);
  ctx.textBaseline = "alphabetic";

  const blue = "#3b82f6";
  const muted = "#94a3b8";
  const borderCol = "rgba(255, 255, 255, 0.1)";

  // Load Logo safely
  let logoImage: HTMLImageElement | null = null;
  const logoSrc = input.logoUrl || "/favicon.ico";
  try {
    const isExternal = logoSrc.startsWith("http");
    let safeSrc = logoSrc;
    
    if (isExternal) {
      // Fetch as blob to guarantee CORS check passes and never taints canvas
      const res = await fetch(logoSrc, { mode: "cors" });
      if (!res.ok) throw new Error("Failed to fetch logo");
      const blob = await res.blob();
      safeSrc = URL.createObjectURL(blob);
    }
    
    logoImage = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = safeSrc;
    });
    
    if (isExternal) {
      URL.revokeObjectURL(safeSrc);
    }
  } catch (e) {
    console.warn("Failed to load logo for poster:", e);
  }

  // ---------------------------------------------------------------- background (Modern Dark Gradient)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#020617");    // Slate 950
  bg.addColorStop(0.5, "#0f172a");  // Slate 900
  bg.addColorStop(1, "#1e1b4b");    // Deep indigo
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  
  // Decorative ambient glow
  const glow = ctx.createRadialGradient(width - 200, 200, 0, width - 200, 200, 800);
  glow.addColorStop(0, "rgba(59, 130, 246, 0.15)");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // ---------------------------------------------------------------- header
  // Logo Icon
  if (logoImage) {
    ctx.drawImage(logoImage, pad, 40, 52, 52);
  } else {
    ctx.fillStyle = blue;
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

  ctx.font = "900 66px Inter, Helvetica, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Class ", pad, 200);
  const classWidth = ctx.measureText("Class ").width;
  
  const gradientText = ctx.createLinearGradient(pad + classWidth, 0, pad + classWidth + 300, 0);
  gradientText.addColorStop(0, "#3b82f6");
  gradientText.addColorStop(1, "#8b5cf6");
  ctx.fillStyle = gradientText;
  ctx.fillText("Routine", pad + classWidth, 200);
  
  ctx.fillStyle = muted;
  ctx.font = "600 22px Inter, Helvetica, sans-serif";
  ctx.fillText(input.department, pad, 234);

  const cards: [string, string | string[]][] = [];
  
  if (input.teacher) {
    if (input.teacherDetails?.name) {
      cards.push(["Teacher", input.teacherDetails.name]);
    } else {
      cards.push(["Teacher", input.teacher]);
    }
    
    if (input.teacherDetails?.designation) {
      cards.push(["Designation", input.teacherDetails.designation]);
    }
    
    if (input.teacherDetails?.email || input.teacherDetails?.number) {
      const contact: string[] = [];
      if (input.teacherDetails.number) contact.push(input.teacherDetails.number);
      if (input.teacherDetails.email) contact.push(input.teacherDetails.email);
      cards.push(["Contact", contact]);
    } else if (!input.teacherDetails?.designation) {
      cards.push(["Routine", "Weekly Schedule"]);
    }
    
    cards.push(["Effective From", input.effectiveFrom || input.semester || "—"]);
  } else {
    cards.push(
      ["Section", input.section],
      ["Batch", input.batch],
      ["Effective From", input.effectiveFrom || input.semester || "—"]
    );
  }

  const cardWidth = cards.length > 3 ? 240 : 286;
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

    ctx.fillStyle = "rgba(59, 130, 246, 0.1)"; // Blue tint
    roundRect(ctx, currentX + 24, 142, 52, 52, 14);
    ctx.fill();
    
    // Draw Lucide icon
    ctx.save();
    ctx.translate(currentX + 24 + 11.6, 142 + 11.6);
    ctx.scale(1.2, 1.2);
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let iconPath = new Path2D("M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8 14h.01 M12 14h.01 M16 14h.01 M8 18h.01 M12 18h.01 M16 18h.01");
    if (label === "Section" || label === "Batch") iconPath = new Path2D("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75");
    else if (label === "Effective From") iconPath = new Path2D("M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z");
    else if (label === "Teacher") iconPath = new Path2D("M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2 M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8z");
    else if (label === "Designation") iconPath = new Path2D("M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16 M2 10h20 M6 14v-2 M18 14v-2 M2 14h20 M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2");
    else if (label === "Contact") iconPath = new Path2D("M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z");
    ctx.stroke(iconPath);
    ctx.restore();
    
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px Inter, Helvetica, sans-serif";
    ctx.fillText(label, currentX + 92, 160);
    
    ctx.fillStyle = "#f8fafc";
    if (Array.isArray(value)) {
      ctx.font = "600 11.5px Inter, Helvetica, sans-serif";
      let textY = 180;
      for (const line of value) {
        ctx.fillText(truncate(ctx, line, cardWidth - 100), currentX + 92, textY);
        textY += 16;
      }
    } else {
      ctx.font = value.length > 15 ? "700 15px Inter, Helvetica, sans-serif" : "800 19px Inter, Helvetica, sans-serif";
      ctx.fillText(truncate(ctx, value, cardWidth - 100), currentX + 92, 186);
    }
    
    currentX += cardWidth;
  }

  if (input.semester) {
    ctx.textAlign = "right";
    ctx.fillStyle = muted;
    ctx.font = "700 15px Inter, Helvetica, sans-serif";
    ctx.fillText(spaced(input.semester.toUpperCase()), width - pad, 258);
    ctx.textAlign = "left";
  }

  // ------------------------------------------------------------------ grid
  const gridX = pad;
  const gridWidth = width - pad * 2;
  const gridInset = 16;
  const gridInnerWidth = gridWidth - gridInset * 2;
  const gap = 10;
  const timeWidth = 200;
  const dayWidth =
    (gridInnerWidth - timeWidth - gap * POSTER_DAYS.length) / POSTER_DAYS.length;

  ctx.save();
  // Soft shadow for main grid
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "rgba(30, 41, 59, 0.4)";
  roundRect(ctx, gridX, headerHeight - 20, gridWidth, height - headerHeight - footerHeight + 20, 32);
  ctx.fill();
  ctx.shadowColor = "transparent";

  const innerX = gridX + gridInset;
  let y = headerHeight;

  const headerCell = (
    x: number,
    w: number,
    title: string,
    subtitle: string,
    style: { bg: string; text: string; bar?: string },
  ) => {
    const gradient = ctx.createLinearGradient(x, y, x, y + gridHeaderHeight);
    gradient.addColorStop(0, "rgba(30, 41, 59, 0.8)");
    gradient.addColorStop(1, "rgba(15, 23, 42, 0.9)");
    
    ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, w, gridHeaderHeight - 12, 16);
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, w, gridHeaderHeight - 12, 16);
    ctx.stroke();

    if (style.bar) {
      ctx.fillStyle = style.bar;
      roundRect(ctx, x + w / 2 - 16, y, 32, 4, 2);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = style.text;
    ctx.font = "800 20px Inter, Helvetica, sans-serif";
    ctx.fillText(title, x + w / 2, y + 30);
    if (subtitle) {
      ctx.font = "700 12px Inter, Helvetica, sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.fillText(spaced(subtitle), x + w / 2, y + 50);
    }
    ctx.textAlign = "left";
  };

  headerCell(innerX, timeWidth, "Time", "", { bg: "rgba(15, 23, 42, 0.6)", text: "#ffffff" });
  POSTER_DAYS.forEach((day, index) => {
    const defaultStyle = DAY_STYLE[day] || { bar: "#3b82f6" };
    const style = { bg: "rgba(15, 23, 42, 0.6)", text: "#ffffff", bar: defaultStyle.bar };
    headerCell(
      innerX + timeWidth + gap + index * (dayWidth + gap),
      dayWidth,
      day,
      day.slice(0, 3).toUpperCase(),
      style,
    );
  });
  y += gridHeaderHeight;

  if (slots.length === 0) {
    ctx.fillStyle = muted;
    ctx.font = "500 20px Inter, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("No classes published yet.", width / 2, y + 50);
    ctx.textAlign = "left";
  }

  for (const slot of slots) {
    // time cell
    const timeGrad = ctx.createLinearGradient(innerX, y, innerX + timeWidth, y);
    timeGrad.addColorStop(0, "rgba(30, 41, 59, 0.6)");
    timeGrad.addColorStop(1, "rgba(15, 23, 42, 0.3)");
    ctx.fillStyle = timeGrad;
    roundRect(ctx, innerX, y, timeWidth, rowHeight - 12, 16);
    ctx.fill();
    
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    roundRect(ctx, innerX, y, timeWidth, rowHeight - 12, 16);
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "800 19px Inter, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(slot.label, innerX + timeWidth / 2, y + (rowHeight - 12) / 2 + 7);
    ctx.textAlign = "left";

    POSTER_DAYS.forEach((day, index) => {
      const x = innerX + timeWidth + gap + index * (dayWidth + gap);
      const cellEntries = posterCells(input.classes, day, slot);
      const entry = cellEntries[0];
      const cellHeight = rowHeight - 12;
      if (!entry) {
        ctx.fillStyle = "rgba(30, 41, 59, 0.3)";
        roundRect(ctx, x, y, dayWidth, cellHeight, 16);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
        ctx.lineWidth = 1;
        roundRect(ctx, x, y, dayWidth, cellHeight, 16);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
        ctx.font = "700 20px Inter, Helvetica, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("—", x + dayWidth / 2, y + cellHeight / 2 + 7);
        ctx.textAlign = "left";
        return;
      }
      
      const dayStyle = DAY_STYLE[day] ?? { bg: "#eef2ff", text: blue, bar: blue };
      const isCounseling = entry.isCounseling;
      
      ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = isCounseling ? dayStyle.bar + "26" : "rgba(30, 41, 59, 0.6)";
      roundRect(ctx, x, y, dayWidth, cellHeight, 16);
      ctx.fill();
      ctx.shadowColor = "transparent";

      ctx.strokeStyle = isCounseling ? dayStyle.bar + "66" : "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      roundRect(ctx, x, y, dayWidth, cellHeight, 16);
      ctx.stroke();

      if (!isCounseling) {
        ctx.fillStyle = dayStyle.bar;
        roundRect(ctx, x, y + 10, 6, cellHeight - 20, 3);
        ctx.fill();
      }

      const textX = x + 20;
      const textWidth = dayWidth - 32;
      
      let currentY = y + 30;
      
      if (isCounseling) {
        const centerX = x + dayWidth / 2;
        const middleY = y + cellHeight / 2;
        ctx.textAlign = "center";
        
        const rooms = cellEntries
          .map((item) => (item.rawRoom || item.room) ? `Room: ${item.rawRoom || item.room}` : null)
          .filter(Boolean)
          .join("  /  ");
        
          if (rooms) {
            ctx.fillStyle = dayStyle.bar;
            ctx.font = "900 21px Inter, Helvetica, sans-serif";
            ctx.fillText(truncate(ctx, "Counseling Hour", dayWidth - 10), centerX, middleY - 6);
            
            ctx.fillStyle = dayStyle.bar + "cc";
            ctx.font = "800 16px Inter, Helvetica, sans-serif";
            ctx.fillText(truncate(ctx, rooms, dayWidth - 10), centerX, middleY + 20);
          } else {
            ctx.fillStyle = dayStyle.bar;
            ctx.font = "900 21px Inter, Helvetica, sans-serif";
            ctx.fillText(truncate(ctx, "Counseling Hour", dayWidth - 10), centerX, middleY + 7);
          }
        
        ctx.textAlign = "left"; // reset
      } else {
        // Line 1: Course Code
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 21px Inter, Helvetica, sans-serif";
        ctx.fillText(
          truncate(ctx, cellEntries.map(courseLabel).join("  /  "), textWidth),
          textX,
          currentY,
        );
        currentY += 22;
        
        // Line 2: Course Name
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 16px Inter, Helvetica, sans-serif";
        const courseNames = cellEntries.map(item => item.courseName || "").filter(Boolean).join("  /  ");
        if (courseNames) {
          const lines = wrapTwoLines(ctx, courseNames, textWidth);
          for (const line of lines) {
            ctx.fillText(line, textX, currentY);
            currentY += 20;
          }
        }
        currentY += 2; // Extra spacing
        
        // Line 3: Faculty / Batch
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "700 16px Inter, Helvetica, sans-serif";
        const facOrBatch = cellEntries
          .map((item) => {
            const fac = (item as ClassEntry & { facultyCode?: string }).facultyCode ?? item.teacherInitials ?? item.teacher;
            return input.teacher ? `${item.batch}-${item.section}` : fac;
          })
          .filter(Boolean)
          .join("  /  ");
        ctx.fillText(truncate(ctx, facOrBatch, textWidth), textX, currentY);
        currentY += 22;
        
        // Line 4: Room
        const rooms = cellEntries
          .map((item) => (item.rawRoom || item.room) ? `Room: ${item.rawRoom || item.room}` : null)
          .filter(Boolean)
          .join("  /  ");
        
        if (rooms) {
          ctx.fillStyle = "#60a5fa";
          ctx.font = "800 16px Inter, Helvetica, sans-serif";
          ctx.fillText(truncate(ctx, rooms, textWidth), textX, currentY);
        }
      }
    });

    y += rowHeight;
  }

  // ---------------------------------------------------------------- footer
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

  ctx.fillStyle = "rgba(59, 130, 246, 0.1)"; // Blue tint
  roundRect(ctx, pad + 24, footerY + 24, 48, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#60a5fa";
  ctx.font = "800 24px Inter, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("i", pad + 48, footerY + 56);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 20px Inter, Helvetica, sans-serif";
  ctx.fillText(
    truncate(ctx, input.notice || "Official class routine", width - pad * 2 - 460),
    pad + 92,
    footerY + 48,
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 15px Inter, Helvetica, sans-serif";
  ctx.fillText(
    input.teacher
      ? `Teacher ${input.teacher}${input.semester ? ` · ${input.semester}` : ""}`
      : `Batch ${input.batch} · Section ${input.section}${input.semester ? ` · ${input.semester}` : ""}`,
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

  if (input.creditText) {
    ctx.save();
    
    const centerY = footerY + 48;
    const centerX = width / 2;
    const py = centerY + 12; // Baseline
    
    ctx.font = "italic 900 36px Inter, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    
    // 1. Create sharp horizontal split gradient
    const gradient = ctx.createLinearGradient(0, py - 26, 0, py);
    gradient.addColorStop(0, "#52f1f4");
    gradient.addColorStop(0.53, "#52f1f4");
    gradient.addColorStop(0.53, "#3389b7");
    gradient.addColorStop(1, "#3389b7");
    
    // 2. Outer White Stroke (Extends around the entire 3D shape)
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#ffffff"; // White
    // Draw offset and center to outline the 3D block
    ctx.strokeText(input.creditText, centerX, py + 5); 
    ctx.strokeText(input.creditText, centerX, py);
    
    // 3. Dark 3D extrusion (Offset down)
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#1a103c"; // Dark purple/blue
    ctx.strokeText(input.creditText, centerX, py + 5);
    ctx.fillStyle = "#1a103c";
    ctx.fillText(input.creditText, centerX, py + 5); // Solid fill for the extrusion
    
    // 4. Dark Outline (Front)
    ctx.strokeText(input.creditText, centerX, py);
    
    // 5. Gradient Fill (Front)
    ctx.fillStyle = gradient;
    ctx.fillText(input.creditText, centerX, py);
    
    ctx.restore();
  }

  return canvas;
}

function spaced(text: string): string {
  return text.split("").join("\u2009");
}

function withAlpha(hex: string): string {
  return `${hex}b3`;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (!text) return "";
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapTwoLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (ctx.measureText(text).width <= maxWidth) return [text];
  
  const words = text.split(' ');
  let line1 = '';
  let i = 0;
  for (; i < words.length; i++) {
    const testLine = line1 + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      break;
    }
    line1 = testLine;
  }
  
  const remainder = words.slice(i).join(' ');
  if (!remainder) return [line1.trim()];
  
  return [line1.trim(), truncate(ctx, remainder, maxWidth)];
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
