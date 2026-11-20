import { toCanvas } from "html-to-image";
import type { ClassEntry } from "./types";
import { formatTime } from "./normalize";
import { cleanExamDate, parseExamDateTimestamp, getDayFromDate } from "@/components/routine/ExamRoutineGrid";
import { ROUTINE_FONTS_CSS } from "./routine-fonts-css";
import { DIUSYNC_LOGO_DATA_URL } from "./routine-logo";

export interface ExamRoutinePosterInput {
  classes: ClassEntry[];
  batch: string;
  section: string;
  semester: string;
  university: string;
  department: string;
  motto?: string;
  notice?: string;
  effectiveFrom?: string;
  examTerm?: string;
  creditText?: string;
  logoUrl?: string;
  allDates?: string[];
  theme?: "dark" | "light" | string;
}

const SLOT_PALETTE: Record<string, string> = {
  A: "#2563eb", // Blue
  B: "#d97706", // Amber
  C: "#059669", // Emerald
  D: "#7c3aed", // Violet
  E: "#e11d48", // Rose
  F: "#06b6d4", // Cyan
};

const MONTH_NAMES_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const WEEKDAY_NAMES_FULL = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
];

interface ParsedExamItem {
  day: string;
  mon: string;
  yr: number;
  wd: string;
  timestamp: number;
  slot: string;
  slotColor: string;
  time: string;
  code: string;
  name: string;
  rooms: string;
}

function parseExamDateTime(c: ClassEntry): {
  day: string;
  mon: string;
  yr: number;
  wd: string;
  timestamp: number;
} {
  const rawDate = c.date || (c as any).raw?.date;
  const ts = parseExamDateTimestamp(rawDate);
  const currentYear = new Date().getFullYear();

  if (ts > 0) {
    const d = new Date(ts);
    return {
      day: String(d.getDate()),
      mon: MONTH_NAMES_SHORT[d.getMonth()] || "Oct",
      yr: d.getFullYear() || currentYear,
      wd: WEEKDAY_NAMES_FULL[d.getDay()] || "Wednesday",
      timestamp: ts,
    };
  }

  // Fallback parsing from text
  if (rawDate) {
    const cleaned = cleanExamDate(rawDate);
    const parts = cleaned.split(/[-/.]/);
    if (parts.length >= 2) {
      const dNum = parseInt(parts[0], 10);
      const mNum = parseInt(parts[1], 10);
      let yNum = parts[2] ? parseInt(parts[2], 10) : currentYear;
      if (yNum < 100) yNum += 2000;
      const d = new Date(yNum, (mNum || 1) - 1, dNum || 1);
      return {
        day: String(dNum || 1),
        mon: MONTH_NAMES_SHORT[d.getMonth()] || "Oct",
        yr: yNum,
        wd: WEEKDAY_NAMES_FULL[d.getDay()] || c.day || "Day",
        timestamp: d.getTime(),
      };
    }
  }

  const d = new Date();
  return {
    day: String(d.getDate()),
    mon: MONTH_NAMES_SHORT[d.getMonth()],
    yr: currentYear,
    wd: c.day || "Wednesday",
    timestamp: d.getTime(),
  };
}

function renderRoomSpans(roomsStr: string): string {
  if (!roomsStr || !roomsStr.trim()) {
    return "<span>Check Seat Plan</span>";
  }
  return roomsStr
    .split(/,\s*/)
    .map((r) => {
      const trimmed = r.trim();
      if (!trimmed) return "";
      const m = trimmed.match(/^(.*?)\s*\((\d+)\)$/);
      if (m) {
        return `<span>${m[1]}<i>${m[2]}</i></span>`;
      }
      return `<span>${trimmed}</span>`;
    })
    .join("");
}

/**
 * Generates an exact 1600x900 pixel canvas for the Examination Routine,
 * matching C:\Users\nursa\Downloads\diu-sync-exam-routine-export.html down to every pixel.
 */
export async function renderExamRoutinePoster(
  input: ExamRoutinePosterInput
): Promise<HTMLCanvasElement> {
  const university = input.university || "Daffodil International University";
  let department = input.department || "Department of Software Engineering";
  if (!department.toLowerCase().startsWith("department") && !department.toLowerCase().startsWith("faculty")) {
    department = `Department of ${department}`;
  }

  const batch = input.batch || "—";
  const section = input.section || "—";

  // Title formatting: e.g. "Midterm Exams", "Final Exams"
  let examTitle = input.examTerm || "Midterm Exams";
  if (!/exam/i.test(examTitle)) {
    examTitle = `${examTitle.trim()} Exams`;
  }

  // Parse all classes into exam items
  const rawItems: {
    dt: ReturnType<typeof parseExamDateTime>;
    c: ClassEntry;
    slot: string;
    time: string;
    code: string;
    name: string;
    roomPart: string;
  }[] = [];

  for (const c of input.classes) {
    // Only process classes that have exam date/info
    const dt = parseExamDateTime(c);

    // Slot
    let rawSlot = (c as any).slot || (c as any).raw?.slot || (c as any).raw?.slotName;
    let slotLetter = "";
    if (rawSlot) {
      const cleaned = String(rawSlot).replace(/^slot\s*/i, "").trim().toUpperCase();
      if (cleaned) slotLetter = cleaned[0];
    }

    // Time
    let timeStr = "";
    if (c.startTime && c.endTime) {
      timeStr = `${formatTime(c.startTime)} – ${formatTime(c.endTime)}`;
    } else if ((c as any).raw?.slotTime) {
      timeStr = String((c as any).raw.slotTime);
    } else {
      timeStr = "9:00 AM – 10:30 AM";
    }

    // Course code & title
    const code = c.courseCode || (c as any).raw?.code || "COURSE";
    const name = c.courseName || (c as any).raw?.title || "";

    // Room
    let roomPart = "";
    const rawRoomsArray = (c as any).raw?.rooms;
    if (Array.isArray(rawRoomsArray) && rawRoomsArray.length > 0) {
      roomPart = rawRoomsArray
        .map((r: any) => {
          const rName = String(r.room || "").trim();
          return r.seats ? `${rName} (${r.seats})` : rName;
        })
        .join(", ");
    } else if (typeof c.room === "string" && c.room.trim()) {
      roomPart = c.room.trim();
    }

    rawItems.push({
      dt,
      c,
      slot: slotLetter,
      time: timeStr,
      code,
      name,
      roomPart,
    });
  }

  // Determine slot letters if any are missing
  const uniqueTimes = Array.from(new Set(rawItems.map((r) => r.time))).sort();
  const slotLetters = ["A", "B", "C", "D", "E", "F"];

  // Merge identical courses on the same date into single card with combined rooms
  const groupMap = new Map<string, ParsedExamItem>();

  for (const item of rawItems) {
    let slot = item.slot;
    if (!slot) {
      const tIdx = uniqueTimes.indexOf(item.time);
      slot = slotLetters[tIdx >= 0 ? tIdx % slotLetters.length : 0];
    }
    const slotColor = SLOT_PALETTE[slot] || "#2563eb";

    const groupKey = `${item.dt.day}_${item.dt.mon}_${item.code}`;

    if (groupMap.has(groupKey)) {
      const existing = groupMap.get(groupKey)!;
      if (item.roomPart && !existing.rooms.includes(item.roomPart)) {
        existing.rooms = existing.rooms ? `${existing.rooms}, ${item.roomPart}` : item.roomPart;
      }
    } else {
      groupMap.set(groupKey, {
        day: item.dt.day,
        mon: item.dt.mon,
        yr: item.dt.yr,
        wd: item.dt.wd,
        timestamp: item.dt.timestamp,
        slot,
        slotColor,
        time: item.time,
        code: item.code,
        name: item.name,
        rooms: item.roomPart,
      });
    }
  }

  // Sort chronologically
  const examItems = Array.from(groupMap.values()).sort((a, b) => a.timestamp - b.timestamp);

  // Term text in meta, e.g. "Fall 2026"
  const detectedYear = examItems[0]?.yr || new Date().getFullYear();
  let termStr = input.semester || "Fall";
  if (!new RegExp(`\\b${detectedYear}\\b`).test(termStr)) {
    termStr = `${termStr} ${detectedYear}`.trim();
  }

  // Cards layout logic:
  // If > 4 exams, apply .ex-cmp and .ex-xs with 2 rows!
  const isCompact = examItems.length > 4;
  const numColumns = isCompact ? Math.ceil(examItems.length / 2) : Math.max(1, Math.min(4, examItems.length));

  let cardsGridClasses = "ex-cards";
  if (isCompact) {
    cardsGridClasses += " ex-cmp ex-xs";
  }

  let gridColumnsStyle = `grid-template-columns: repeat(${numColumns}, minmax(0, 1fr));`;
  if (isCompact) {
    gridColumnsStyle += " grid-template-rows: repeat(2, minmax(0, 1fr));";
  }

  // Render cards HTML
  let cardsHtml = "";
  for (let i = 0; i < examItems.length; i++) {
    const e = examItems[i];
    const cardNum = String(i + 1).padStart(2, "0");
    const roomsHtml = renderRoomSpans(e.rooms);

    cardsHtml += `
<article class="ex-x" style="--k:${e.slotColor}">
  <div class="ex-dt">
    <b>${e.day}</b>
    <div>
      <strong>${e.mon} ${e.yr}</strong>
      <span>${e.wd}</span>
    </div>
    <span class="ex-no">${cardNum}</span>
  </div>
  <div class="ex-tm">
    <span class="ex-sl">SLOT ${e.slot}</span>
    <b>${e.time}</b>
  </div>
  <div class="ex-cs">
    <h2>${e.code}</h2>
    <p>${e.name}</p>
  </div>
  <div class="ex-rm">
    <small>Rooms</small>
    <div>${roomsHtml}</div>
  </div>
</article>`;
  }

  const noticeText =
    input.notice || "Follow the university instructions and bring your Admit Card to the examination hall.";
  const creditSub = input.creditText || "Generated via DIU Sync";

  const logoSrc = input.logoUrl?.startsWith("data:") ? input.logoUrl : DIUSYNC_LOGO_DATA_URL;

  // Create isolated offscreen container
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "0";
  container.style.width = "1600px";
  container.style.height = "900px";
  container.style.zIndex = "-99999";
  container.style.pointerEvents = "none";

  container.innerHTML = `
<style>
${ROUTINE_FONTS_CSS}
#diu-exam-sheet * { box-sizing: border-box; margin: 0; padding: 0; }
#diu-exam-sheet { width: 1600px; height: 900px; background: #efeee9; padding: 30px 48px 26px; display: flex; flex-direction: column; gap: 20px; overflow: hidden; font-family: Geist, system-ui, sans-serif; color: #0e0e0c; }
#diu-exam-sheet .ex-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; background: transparent; border: 0 !important; border-bottom: 0 !important; position: static !important; }
#diu-exam-sheet .ex-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
#diu-exam-sheet .ex-logo { width: 38px; height: 38px; object-fit: contain; flex: none; display: block; }
#diu-exam-sheet .ex-brand b { display: block; font-size: 17px; font-weight: 700; letter-spacing: -0.01em; color: #0e0e0c; white-space: nowrap; }
#diu-exam-sheet .ex-brand div span { font-size: 11.5px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #4a4944; white-space: nowrap; }
#diu-exam-sheet h1 { font: 800 76px/0.9 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.05em; color: #0e0e0c; margin: 0; white-space: nowrap; }
#diu-exam-sheet .ex-meta { display: flex; flex-direction: row; gap: 38px; padding-bottom: 4px; }
#diu-exam-sheet .ex-meta div { padding-left: 18px; border-left: 2px solid #0e0e0c; white-space: nowrap; }
#diu-exam-sheet .ex-meta small { display: block; font-size: 11px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #4a4944; margin-bottom: 5px; white-space: nowrap; }
#diu-exam-sheet .ex-meta b { font: 800 38px/1 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.04em; color: #0e0e0c; white-space: nowrap; }
#diu-exam-sheet .ex-cards { flex: 1; min-height: 0; display: grid; gap: 14px; border-top: 3px solid #0e0e0c; padding-top: 20px; }
#diu-exam-sheet .ex-x { position: relative; overflow: hidden; display: flex; flex-direction: column; background: #fff; border-radius: 22px; padding: 28px 24px 22px; min-height: 0; }
#diu-exam-sheet .ex-dt { display: flex; align-items: flex-end; gap: 16px; }
#diu-exam-sheet .ex-dt > b { font: 800 128px/0.8 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.07em; color: #0e0e0c; }
#diu-exam-sheet .ex-dt div { padding-bottom: 2px; white-space: nowrap; }
#diu-exam-sheet .ex-dt strong { display: block; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: #0e0e0c; }
#diu-exam-sheet .ex-dt span { font-size: 17px; color: #4a4944; }
#diu-exam-sheet .ex-no { margin-left: auto; align-self: flex-start; font: 700 12px Geist, sans-serif; letter-spacing: 0.14em; color: #0e0e0c; }
#diu-exam-sheet .ex-tm { display: flex; align-items: center; gap: 10px; margin-top: 28px; padding-top: 26px; border-top: 2px solid #efeee9; }
#diu-exam-sheet .ex-sl { flex: none; white-space: nowrap; gap: 7px; height: 30px; padding: 0 12px 0 10px; border-radius: 999px; display: inline-flex; align-items: center; font: 700 12.5px Geist, sans-serif; letter-spacing: 0.06em; background: var(--k); color: #fff; }
#diu-exam-sheet .ex-sl::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #fff; }
#diu-exam-sheet .ex-tm b { white-space: nowrap; font: 800 22px "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.03em; color: #0e0e0c; }
#diu-exam-sheet .ex-cs { margin-top: 28px; }
#diu-exam-sheet .ex-cs h2 { font: 800 40px/1 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.045em; color: #0e0e0c; }
#diu-exam-sheet .ex-cs p { margin-top: 10px; font-size: 18px; line-height: 1.35; color: #4a4944; }
#diu-exam-sheet .ex-rm { margin-top: auto; padding-top: 18px; }
#diu-exam-sheet .ex-rm small { display: block; font-size: 12px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #4a4944; margin-bottom: 9px; }
#diu-exam-sheet .ex-rm div { display: flex; flex-wrap: wrap; gap: 8px; }
#diu-exam-sheet .ex-rm span { display: inline-flex; align-items: center; gap: 7px; height: 42px; padding: 0 7px 0 14px; border-radius: 13px; background: #efeee9; font-size: 19px; font-weight: 800; letter-spacing: -0.025em; color: #0e0e0c; }
#diu-exam-sheet .ex-rm span i { font: 700 14px Geist, sans-serif; font-style: normal; min-width: 30px; height: 28px; border-radius: 6px; padding: 0 6px; display: grid; place-items: center; background: #0e0e0c; color: #fff; }
#diu-exam-sheet .ex-rm span:not(:has(i)) { padding-right: 14px; }
#diu-exam-sheet .ex-cards:not(.ex-cmp) .ex-rm div { flex-direction: column; }
#diu-exam-sheet .ex-cards:not(.ex-cmp) .ex-rm span { width: 100%; justify-content: space-between; padding-left: 16px; padding-right: 8px; }
#diu-exam-sheet .ex-ft { display: flex; justify-content: space-between; align-items: center; gap: 30px; padding-top: 14px; border-top: 3px solid #0e0e0c; }
#diu-exam-sheet .ex-ft p { display: flex; align-items: center; gap: 10px; padding: 9px 16px 9px 12px; border-radius: 999px; background: #fff; font-size: 14.5px; font-weight: 600; letter-spacing: -0.01em; color: #0e0e0c; }
#diu-exam-sheet .ex-ft svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; flex: none; }
#diu-exam-sheet .ex-ft strong { font: 800 20px "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.04em; white-space: nowrap; color: #0e0e0c; }
#diu-exam-sheet .ex-ft strong span { font: 500 13px Geist, sans-serif; letter-spacing: 0; color: #4a4944; margin-right: 8px; }

/* Compact mode styles (when more than 4 exams) */
#diu-exam-sheet .ex-cards.ex-cmp .ex-x { padding: 16px 18px 14px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-dt > b { font-size: 84px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-dt strong { font-size: 18px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-dt span { font-size: 14px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-tm { margin-top: 12px; padding-top: 12px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-tm b { font-size: 18px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-sl { height: 26px; font-size: 11.5px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-cs { margin-top: 12px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-cs h2 { font-size: 28px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-cs p { font-size: 14px; margin-top: 4px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-rm { padding-top: 10px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-rm small { margin-bottom: 6px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-rm span { height: 30px; font-size: 14px; border-radius: 99px; padding-left: 10px; }
#diu-exam-sheet .ex-cards.ex-cmp .ex-rm span i { height: 22px; min-width: 24px; font-size: 12px; }

#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-dt > b { font-size: 64px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-x { padding: 12px 14px 10px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-cs { margin-top: 8px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-cs h2 { font-size: 24px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-cs p { font-size: 12.5px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-tm { margin-top: 8px; padding-top: 8px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-rm small { display: none; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-rm { padding-top: 6px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-rm span { height: 26px; font-size: 12.5px; padding-left: 8px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-rm span i { height: 17px; min-width: 18px; font-size: 10px; }
#diu-exam-sheet .ex-cards.ex-cmp.ex-xs .ex-rm div { gap: 4px; }
</style>
<div id="diu-exam-sheet">
  <div class="ex-top">
    <div>
      <div class="ex-brand">
        <img class="ex-logo" src="${logoSrc}" alt="DIU Sync Logo" />
        <div><b>${university}</b><span>${department}</span></div>
      </div>
      <h1>${examTitle}</h1>
    </div>
    <div class="ex-meta">
      <div><small>Batch</small><b>${batch}</b></div>
      <div><small>Section</small><b>${section}</b></div>
      <div><small>Term</small><b>${termStr}</b></div>
    </div>
  </div>
  <div class="${cardsGridClasses}" style="${gridColumnsStyle}" aria-label="Examination schedule">
    ${cardsHtml}
  </div>
  <div class="ex-ft">
    <p>
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01" stroke-linecap="round"/></svg>
      ${noticeText}
    </p>
    <strong><span>${creditSub}</span>diusync.com</strong>
  </div>
</div>
`;

  document.body.appendChild(container);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const imgEl = container.querySelector(".ex-logo") as HTMLImageElement | null;
    if (imgEl && !imgEl.complete) {
      await new Promise((resolve) => {
        imgEl.onload = resolve;
        imgEl.onerror = resolve;
      });
    }
    const sheet = container.querySelector("#diu-exam-sheet") as HTMLElement;
    const canvas = await toCanvas(sheet, {
      width: 1600,
      height: 900,
      pixelRatio: 2,
      fontEmbedCSS: ROUTINE_FONTS_CSS,
    });
    return canvas;
  } finally {
    document.body.removeChild(container);
  }
}
