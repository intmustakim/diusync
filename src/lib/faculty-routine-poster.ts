import { toCanvas } from "html-to-image";
import type { ClassEntry } from "./types";
import { formatTime, timeToMinutes } from "./normalize";
import type { PosterInput } from "./poster";
import { ROUTINE_FONTS_CSS } from "./routine-fonts-css";
import { DIUSYNC_LOGO_DATA_URL } from "./routine-logo";

export const FACULTY_DAYS: [string, string][] = [
  ["Saturday", "SAT"],
  ["Sunday", "SUN"],
  ["Monday", "MON"],
  ["Tuesday", "TUE"],
  ["Wednesday", "WED"],
  ["Thursday", "THU"],
  ["Friday", "FRI"],
];

const PALETTE = [
  "#2563eb", // Blue
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#f97316", // Orange
  "#06b6d4", // Cyan
  "#6366f1", // Indigo
  "#14b8a6", // Teal
  "#e11d48", // Rose
  "#84cc16", // Lime
  "#3b82f6", // Sky
  "#d97706", // Deep amber
  "#059669", // Deep emerald
  "#7c3aed", // Violet
];

export function getFacultyCourseColorMap(classes: ClassEntry[]): Record<string, string> {
  const map: Record<string, string> = {};
  let colorIdx = 0;
  for (const c of classes) {
    const rawCode = (c.courseCode || "").trim().toUpperCase();
    if (!rawCode) continue;
    if (!map[rawCode]) {
      const root = rawCode.replace(/\d$/, "");
      const match = Object.keys(map).find((k) => k.replace(/\d$/, "") === root);
      if (match && map[match]) {
        map[rawCode] = map[match];
      } else {
        map[rawCode] = PALETTE[colorIdx % PALETTE.length];
        colorIdx++;
      }
    }
  }
  return map;
}

export function getFacultyTimeSlots(classes: ClassEntry[]): { start: string; end: string }[] {
  const standard = [
    { start: "8:30 AM", end: "10:00 AM" },
    { start: "10:00 AM", end: "11:30 AM" },
    { start: "11:30 AM", end: "1:00 PM" },
    { start: "1:00 PM", end: "2:30 PM" },
    { start: "2:30 PM", end: "4:00 PM" },
    { start: "4:00 PM", end: "5:30 PM" },
  ];

  const nonStandard: { start: string; end: string }[] = [];
  for (const c of classes) {
    if (!c.startTime || !c.endTime) continue;
    const cStart = timeToMinutes(c.startTime);
    const matched = standard.some((s) => Math.abs(timeToMinutes(s.start) - cStart) < 25);
    if (!matched) {
      const alreadyAdded = nonStandard.some((s) => Math.abs(timeToMinutes(s.start) - cStart) < 25);
      if (!alreadyAdded) {
        nonStandard.push({
          start: formatTime(c.startTime),
          end: formatTime(c.endTime),
        });
      }
    }
  }

  const all = [...standard, ...nonStandard];
  return all.sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
}

function normalizeDay(day: string): string {
  const d = (day || "").trim().toLowerCase();
  if (d.startsWith("sat")) return "Saturday";
  if (d.startsWith("sun")) return "Sunday";
  if (d.startsWith("mon")) return "Monday";
  if (d.startsWith("tue")) return "Tuesday";
  if (d.startsWith("wed")) return "Wednesday";
  if (d.startsWith("thu")) return "Thursday";
  if (d.startsWith("fri")) return "Friday";
  return day;
}

const LAB_ICON =
  '<span class="rt-lab"><svg viewBox="0 0 24 24"><path d="M10 2v7.5a2 2 0 0 1-.2.9L4.7 20.5a1 1 0 0 0 .9 1.5h12.8a1 1 0 0 0 .9-1.5l-5.1-10.1a2 2 0 0 1-.2-.9V2M8.5 2h7M7 16h10"/></svg>LAB</span>';

/**
 * Generates an exact 1600x900 pixel canvas for the Faculty Class Routine,
 * matching C:\Users\nursa\Downloads\diu-sync-routine-faculty-export.html down to every pixel.
 */
export async function renderFacultyRoutinePoster(
  input: PosterInput & { logoUrl?: string }
): Promise<HTMLCanvasElement> {
  const times = getFacultyTimeSlots(input.classes);
  const colorKey = getFacultyCourseColorMap(input.classes);

  const university = input.university || "Daffodil International University";

  let deptShort = input.department || "SWE";
  deptShort = deptShort.replace(/^department of\s+/i, "").replace(/^faculty of\s+/i, "").trim() || "SWE";
  const deptFull = `Department of ${deptShort}`;

  let teacherCode =
    input.teacher ||
    input.classes[0]?.teacherInitials ||
    input.classes[0]?.facultyCode ||
    input.teacherDetails?.name ||
    "—";

  if (teacherCode.length > 8 && input.classes[0]?.teacherInitials) {
    teacherCode = input.classes[0].teacherInitials;
  }

  const semester = input.semester || "Fall";
  const effectiveFrom = input.effectiveFrom || "03-10-26";

  // Build grid items
  let gridHtml = "<div></div>";
  for (const day of FACULTY_DAYS) {
    gridHtml += `<div class="rt-dh"><b>${day[0]}</b><small>${day[1]}</small></div>`;
  }

  for (let r = 0; r < times.length; r++) {
    const t = times[r];
    gridHtml += `<div class="rt-t"><b>${t.start}</b><span>to ${t.end}</span></div>`;

    for (let d = 0; d < FACULTY_DAYS.length; d++) {
      const dayName = FACULTY_DAYS[d][0];
      const matchingClasses = input.classes.filter((c) => {
        if (normalizeDay(c.day) !== dayName) return false;
        const cStart = timeToMinutes(c.startTime);
        const tStart = timeToMinutes(t.start);
        return Math.abs(cStart - tStart) < 25;
      });

      if (matchingClasses.length === 0) {
        gridHtml += `<div class="rt-e"></div>`;
      } else if (matchingClasses.length === 1) {
        const x = matchingClasses[0];
        const code = x.courseCode || "—";
        const color = colorKey[code.toUpperCase()] || "#2563eb";

        let tag = "";
        if (x.labSection) {
          tag = x.labSection.startsWith(x.section) ? x.labSection : `${x.section}${x.labSection}`;
        } else if (x.section && x.section !== "ALL") {
          tag = x.section;
        } else if (x.batch) {
          tag = x.batch;
        }

        const isLab = Boolean(
          x.labSection ||
            (x.courseName && x.courseName.toLowerCase().includes("lab")) ||
            (x.courseCode && x.courseCode.toUpperCase().endsWith("L")) ||
            (x.room && x.room.toLowerCase().includes("lab"))
        );

        const room = x.room || x.rawRoom || "—";

        gridHtml += `<article class="rt-c" style="--k:${color}"><h3><span>${code}${
          tag ? `<i>${tag}</i>` : ""
        }</span>${isLab ? LAB_ICON : ""}</h3><div><span>Room</span><span>${room}</span></div></article>`;
      } else {
        gridHtml += `<div style="display:flex;flex-direction:column;gap:4px;height:100%;min-height:0;">`;
        for (const x of matchingClasses) {
          const code = x.courseCode || "—";
          const color = colorKey[code.toUpperCase()] || "#2563eb";
          let tag = "";
          if (x.labSection) {
            tag = x.labSection.startsWith(x.section) ? x.labSection : `${x.section}${x.labSection}`;
          } else if (x.section && x.section !== "ALL") {
            tag = x.section;
          }

          const isLab = Boolean(
            x.labSection ||
              (x.courseName && x.courseName.toLowerCase().includes("lab")) ||
              (x.courseCode && x.courseCode.toUpperCase().endsWith("L"))
          );
          const room = x.room || x.rawRoom || "—";

          gridHtml += `<article class="rt-c" style="--k:${color};flex:1;padding:6px 10px 5px 14px;"><h3 style="font-size:18px;"><span>${code}${
            tag ? `<i>${tag}</i>` : ""
          }</span>${isLab ? LAB_ICON : ""}</h3><div style="padding-top:2px;"><span>Room</span><span style="font-size:13px;">${room}</span></div></article>`;
        }
        gridHtml += `</div>`;
      }
    }
  }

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
#diu-faculty-sheet * { box-sizing: border-box; margin: 0; padding: 0; }
#diu-faculty-sheet { width: 1600px; height: 900px; background: #f7f6f2; padding: 30px 48px 26px; display: flex; flex-direction: column; gap: 16px; overflow: hidden; font-family: Geist, system-ui, sans-serif; color: #0e0e0c; }
#diu-faculty-sheet .rt-top { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; background: transparent; }
#diu-faculty-sheet .rt-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
#diu-faculty-sheet .rt-logo { width: 38px; height: 38px; object-fit: contain; flex: none; display: block; }
#diu-faculty-sheet .rt-brand b { display: block; font-size: 17px; font-weight: 700; letter-spacing: -0.01em; color: #0e0e0c; white-space: nowrap; }
#diu-faculty-sheet .rt-brand div span { font-size: 11.5px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #6d6c66; white-space: nowrap; }
#diu-faculty-sheet h1 { font: 800 76px/0.9 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.05em; color: #0e0e0c; margin: 0; white-space: nowrap; }
#diu-faculty-sheet .rt-meta { display: flex; flex-direction: row; gap: 38px; padding-bottom: 4px; }
#diu-faculty-sheet .rt-meta div { padding-left: 18px; border-left: 2px solid #0e0e0c; white-space: nowrap; }
#diu-faculty-sheet .rt-meta small { display: block; font-size: 11px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #6d6c66; margin-bottom: 5px; white-space: nowrap; }
#diu-faculty-sheet .rt-meta b { font: 800 38px/1 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.04em; color: #0e0e0c; white-space: nowrap; }
#diu-faculty-sheet .rt-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 116px repeat(7, minmax(0, 1fr)); grid-template-rows: auto repeat(${times.length}, minmax(0, 1fr)); gap: 6px; }
#diu-faculty-sheet .rt-dh { padding: 0 4px 8px; border-bottom: 3px solid #0e0e0c; margin-bottom: 2px; }
#diu-faculty-sheet .rt-dh b { display: inline; font-size: 17px; font-weight: 700; letter-spacing: -0.02em; color: #0e0e0c; }
#diu-faculty-sheet .rt-dh small { margin-left: 6px; font-size: 10.5px; font-weight: 600; letter-spacing: 0.18em; color: #8a8982; }
#diu-faculty-sheet .rt-t { display: flex; flex-direction: column; justify-content: center; padding: 0 4px; }
#diu-faculty-sheet .rt-t b { font: 800 18px/1.1 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.03em; color: #0e0e0c; }
#diu-faculty-sheet .rt-t span { font-size: 12px; color: #6d6c66; margin-top: 2px; }
#diu-faculty-sheet .rt-c { position: relative; display: flex; flex-direction: column; gap: 3px; padding: 10px 11px 9px 17px; border-radius: 12px; background: #fff; border: 1px solid #e6e4dd; min-height: 0; }
#diu-faculty-sheet .rt-c::before { content: ""; position: absolute; left: 0; top: 12px; bottom: 12px; width: 5px; border-radius: 0 5px 5px 0; background: var(--k); }
#diu-faculty-sheet .rt-c h3 { display: flex; align-items: center; justify-content: space-between; gap: 6px; font: 800 24px/1 "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.035em; color: #0e0e0c; }
#diu-faculty-sheet .rt-c h3 i { font: 600 14px Geist, sans-serif; font-style: normal; letter-spacing: 0; color: #8a8982; margin-left: 5px; }
#diu-faculty-sheet .rt-lab { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px 0 5px; border-radius: 999px; font: 700 10px Geist, sans-serif; letter-spacing: 0.1em; color: color-mix(in srgb, var(--k) 62%, #000); background: color-mix(in srgb, var(--k) 15%, #fff); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--k) 30%, #fff); }
#diu-faculty-sheet .rt-lab svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
#diu-faculty-sheet .rt-c div { margin-top: auto; padding-top: 4px; display: flex; justify-content: space-between; gap: 8px; font-size: 14px; font-weight: 700; align-items: baseline; }
#diu-faculty-sheet .rt-c div span:first-child { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 600; color: #6d6c66; }
#diu-faculty-sheet .rt-c div span:last-child { font-size: 16px; letter-spacing: -0.01em; font-weight: 700; color: #0e0e0c; }
#diu-faculty-sheet .rt-e { border-radius: 12px; background: #efeee9; }
#diu-faculty-sheet .rt-ft { display: flex; justify-content: space-between; align-items: center; padding-top: 14px; border-top: 3px solid #0e0e0c; }
#diu-faculty-sheet .rt-ft b { font-size: 17px; letter-spacing: -0.02em; color: #0e0e0c; }
#diu-faculty-sheet .rt-ft span { display: block; font-size: 13px; color: #6d6c66; margin-top: 2px; }
#diu-faculty-sheet .rt-ft strong { font: 800 22px "Bricolage Grotesque", Geist, sans-serif; letter-spacing: -0.04em; color: #0e0e0c; }
</style>
<div id="diu-faculty-sheet">
  <div class="rt-top">
    <div>
      <div class="rt-brand">
        <img class="rt-logo" src="${logoSrc}" alt="DIU Sync Logo" />
        <div><b>${university}</b><span>${deptFull}</span></div>
      </div>
      <h1>Class Routine</h1>
    </div>
    <div class="rt-meta">
      <div><small>Teacher</small><b>${teacherCode}</b></div>
      <div><small>Department</small><b>${deptShort}</b></div>
      <div><small>Term</small><b>${semester}</b></div>
      <div><small>Effective from</small><b>${effectiveFrom}</b></div>
    </div>
  </div>
  <main class="rt-grid" aria-label="Weekly class routine">
    ${gridHtml}
  </main>
  <footer class="rt-ft">
    <div><b>Official class routine</b><span>Teacher ${teacherCode} · ${deptFull} · ${semester}</span></div>
    <strong>DIUSync.com</strong>
  </footer>
</div>
`;

  document.body.appendChild(container);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const imgEl = container.querySelector(".rt-logo") as HTMLImageElement | null;
    if (imgEl && !imgEl.complete) {
      await new Promise((resolve) => {
        imgEl.onload = resolve;
        imgEl.onerror = resolve;
      });
    }
    const sheet = container.querySelector("#diu-faculty-sheet") as HTMLElement;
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
