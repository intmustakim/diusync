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
  '<span class="pfr-lab"><svg viewBox="0 0 24 24"><path d="M10 2v7.5a2 2 0 0 1-.2.9L4.7 20.5a1 1 0 0 0 .9 1.5h12.8a1 1 0 0 0 .9-1.5l-5.1-10.1a2 2 0 0 1-.2-.9V2M8.5 2h7M7 16h10"/></svg>LAB</span>';

/**
 * Generates an exact 1600x900 pixel canvas for the Faculty Class Routine,
 * matching C:\Users\nursa\Downloads\diu-sync-routine-faculty-export.html down to every pixel.
 * Uses completely scoped and isolated pfr-* classes with !important rules to prevent
 * any global CSS or dark mode styles from leaking into the exported image.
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
    gridHtml += `<div class="pfr-dh"><b>${day[0]}</b><small>${day[1]}</small></div>`;
  }

  for (let r = 0; r < times.length; r++) {
    const t = times[r];
    gridHtml += `<div class="pfr-t"><b>${t.start}</b><span>to ${t.end}</span></div>`;

    for (let d = 0; d < FACULTY_DAYS.length; d++) {
      const dayName = FACULTY_DAYS[d][0];
      const matchingClasses = input.classes.filter((c) => {
        if (normalizeDay(c.day) !== dayName) return false;
        const cStart = timeToMinutes(c.startTime);
        const tStart = timeToMinutes(t.start);
        return Math.abs(cStart - tStart) < 25;
      });

      if (matchingClasses.length === 0) {
        gridHtml += `<div class="pfr-e"></div>`;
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

        gridHtml += `<article class="pfr-c" style="--k:${color}"><h3><span>${code}${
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

          gridHtml += `<article class="pfr-c" style="--k:${color};flex:1;padding:6px 10px 5px 14px;"><h3 style="font-size:18px;"><span>${code}${
            tag ? `<i>${tag}</i>` : ""
          }</span>${isLab ? LAB_ICON : ""}</h3><div style="padding-top:2px;"><span>Room</span><span style="font-size:13px;">${room}</span></div></article>`;
        }
        gridHtml += `</div>`;
      }
    }
  }

  const logoSrc = input.logoUrl?.startsWith("data:") ? input.logoUrl : DIUSYNC_LOGO_DATA_URL;

  // Create isolated offscreen container with forced light mode
  const container = document.createElement("div");
  container.className = "light";
  container.setAttribute("data-theme", "light");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "0";
  container.style.width = "1600px";
  container.style.height = "900px";
  container.style.zIndex = "-99999";
  container.style.pointerEvents = "none";
  container.style.colorScheme = "light";

  container.innerHTML = `
<style>
${ROUTINE_FONTS_CSS}
#diu-faculty-sheet * {
  box-sizing: border-box !important;
  margin: 0 !important;
  padding: 0 !important;
}
#diu-faculty-sheet {
  width: 1600px !important;
  height: 900px !important;
  background: #f7f6f2 !important;
  padding: 30px 48px 26px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 16px !important;
  overflow: hidden !important;
  font-family: Geist, system-ui, sans-serif !important;
  color: #0e0e0c !important;
  color-scheme: light !important;
}
#diu-faculty-sheet .pfr-top {
  display: flex !important;
  justify-content: space-between !important;
  align-items: flex-end !important;
  gap: 40px !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-brand {
  display: flex !important;
  align-items: center !important;
  gap: 12px !important;
  margin-bottom: 14px !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-logo {
  width: 38px !important;
  height: 38px !important;
  object-fit: contain !important;
  flex: none !important;
  display: block !important;
}
#diu-faculty-sheet .pfr-brand b {
  display: block !important;
  font-size: 17px !important;
  font-weight: 700 !important;
  letter-spacing: -0.01em !important;
  color: #0e0e0c !important;
  white-space: nowrap !important;
}
#diu-faculty-sheet .pfr-brand div span {
  font-size: 11.5px !important;
  font-weight: 600 !important;
  letter-spacing: 0.16em !important;
  text-transform: uppercase !important;
  color: #6d6c66 !important;
  white-space: nowrap !important;
}
#diu-faculty-sheet h1 {
  font: 800 76px/0.9 "Bricolage Grotesque", Geist, sans-serif !important;
  letter-spacing: -0.05em !important;
  color: #0e0e0c !important;
  margin: 0 !important;
  white-space: nowrap !important;
}
#diu-faculty-sheet .pfr-meta {
  display: flex !important;
  flex-direction: row !important;
  gap: 38px !important;
  padding-bottom: 4px !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-meta div {
  padding-left: 18px !important;
  border-left: 2px solid #0e0e0c !important;
  white-space: nowrap !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-meta small {
  display: block !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  letter-spacing: 0.16em !important;
  text-transform: uppercase !important;
  color: #6d6c66 !important;
  margin-bottom: 5px !important;
  white-space: nowrap !important;
}
#diu-faculty-sheet .pfr-meta b {
  font: 800 38px/1 "Bricolage Grotesque", Geist, sans-serif !important;
  letter-spacing: -0.04em !important;
  color: #0e0e0c !important;
  white-space: nowrap !important;
}
#diu-faculty-sheet .pfr-grid {
  flex: 1 !important;
  min-height: 0 !important;
  display: grid !important;
  grid-template-columns: 116px repeat(7, minmax(0, 1fr)) !important;
  grid-template-rows: auto repeat(${times.length}, minmax(0, 1fr)) !important;
  gap: 6px !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-dh {
  padding: 0 4px 8px !important;
  border: none !important;
  border-bottom: 3px solid #0e0e0c !important;
  margin-bottom: 2px !important;
  background: transparent !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
#diu-faculty-sheet .pfr-dh b {
  display: inline !important;
  font-size: 17px !important;
  font-weight: 700 !important;
  letter-spacing: -0.02em !important;
  color: #0e0e0c !important;
}
#diu-faculty-sheet .pfr-dh small {
  margin-left: 6px !important;
  font-size: 10.5px !important;
  font-weight: 600 !important;
  letter-spacing: 0.18em !important;
  color: #8a8982 !important;
}
#diu-faculty-sheet .pfr-t {
  display: flex !important;
  flex-direction: column !important;
  justify-content: center !important;
  padding: 0 4px !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-t b {
  font: 800 18px/1.1 "Bricolage Grotesque", Geist, sans-serif !important;
  letter-spacing: -0.03em !important;
  color: #0e0e0c !important;
}
#diu-faculty-sheet .pfr-t span {
  font-size: 12px !important;
  color: #6d6c66 !important;
  margin-top: 2px !important;
}
#diu-faculty-sheet .pfr-c {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 3px !important;
  padding: 10px 11px 9px 17px !important;
  border-radius: 12px !important;
  background: #ffffff !important;
  border: 1px solid #e6e4dd !important;
  min-height: 0 !important;
  box-shadow: none !important;
}
#diu-faculty-sheet .pfr-c::before {
  content: "" !important;
  position: absolute !important;
  left: 0 !important;
  top: 12px !important;
  bottom: 12px !important;
  width: 5px !important;
  border-radius: 0 5px 5px 0 !important;
  background: var(--k) !important;
}
#diu-faculty-sheet .pfr-c h3 {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 6px !important;
  font: 800 24px/1 "Bricolage Grotesque", Geist, sans-serif !important;
  letter-spacing: -0.035em !important;
  color: #0e0e0c !important;
  margin: 0 !important;
}
#diu-faculty-sheet .pfr-c h3 i {
  font: 600 14px Geist, sans-serif !important;
  font-style: normal !important;
  letter-spacing: 0 !important;
  color: #8a8982 !important;
  margin-left: 5px !important;
}
#diu-faculty-sheet .pfr-lab {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  height: 20px !important;
  padding: 0 7px 0 5px !important;
  border-radius: 999px !important;
  font: 700 10px Geist, sans-serif !important;
  letter-spacing: 0.1em !important;
  color: color-mix(in srgb, var(--k) 62%, #000) !important;
  background: color-mix(in srgb, var(--k) 15%, #fff) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--k) 30%, #fff) !important;
}
#diu-faculty-sheet .pfr-lab svg {
  width: 12px !important;
  height: 12px !important;
  fill: none !important;
  stroke: currentColor !important;
  stroke-width: 2.2 !important;
  stroke-linecap: round !important;
  stroke-linejoin: round !important;
}
#diu-faculty-sheet .pfr-c div {
  margin-top: auto !important;
  padding-top: 4px !important;
  display: flex !important;
  justify-content: space-between !important;
  gap: 8px !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  align-items: baseline !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-c div span:first-child {
  font-size: 11px !important;
  letter-spacing: 0.14em !important;
  text-transform: uppercase !important;
  font-weight: 600 !important;
  color: #6d6c66 !important;
}
#diu-faculty-sheet .pfr-c div span:last-child {
  font-size: 16px !important;
  letter-spacing: -0.01em !important;
  font-weight: 700 !important;
  color: #0e0e0c !important;
}
#diu-faculty-sheet .pfr-e {
  border-radius: 12px !important;
  background: #efeee9 !important;
  border: none !important;
  box-shadow: none !important;
}
#diu-faculty-sheet .pfr-ft {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  padding-top: 14px !important;
  border: none !important;
  border-top: 3px solid #0e0e0c !important;
  background: transparent !important;
}
#diu-faculty-sheet .pfr-ft b {
  font-size: 17px !important;
  letter-spacing: -0.02em !important;
  color: #0e0e0c !important;
}
#diu-faculty-sheet .pfr-ft span {
  display: block !important;
  font-size: 13px !important;
  color: #6d6c66 !important;
  margin-top: 2px !important;
}
#diu-faculty-sheet .pfr-ft strong {
  font: 800 22px "Bricolage Grotesque", Geist, sans-serif !important;
  letter-spacing: -0.04em !important;
  color: #0e0e0c !important;
}
</style>
<div id="diu-faculty-sheet">
  <div class="pfr-top">
    <div>
      <div class="pfr-brand">
        <img class="pfr-logo" src="${logoSrc}" alt="DIU Sync Logo" />
        <div><b>${university}</b><span>${deptFull}</span></div>
      </div>
      <h1>Class Routine</h1>
    </div>
    <div class="pfr-meta">
      <div><small>Teacher</small><b>${teacherCode}</b></div>
      <div><small>Department</small><b>${deptShort}</b></div>
      <div><small>Term</small><b>${semester}</b></div>
      <div><small>Effective from</small><b>${effectiveFrom}</b></div>
    </div>
  </div>
  <main class="pfr-grid" aria-label="Weekly class routine">
    ${gridHtml}
  </main>
  <footer class="pfr-ft">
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
    const imgEl = container.querySelector(".pfr-logo") as HTMLImageElement | null;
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
