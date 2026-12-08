import type { Contributor } from "./types";
import { normalizeMediaUrl } from "./utils";
import { DIUSYNC_LOGO_DATA_URL } from "./routine-logo";

export type PosterThemeMode = "signature";

export type PosterColorVersion = "champagne" | "website";

export type PosterAccentMood = "champagne" | "emerald" | "cobalt" | "rose";

export type DraggablePosterLayer =
  | "portrait"
  | "name"
  | "logoTile"
  | "watermark"
  | "role"
  | "orbs";

export interface ContributorPosterDraft {
  nameLine1: string;
  nameLine2: string;
  topKicker: string;
  topSub: string;
  metaChip: string;
  roleLine1: string;
  roleLine2: string;
  brandTag: string;
  quoteLine: string;
  handleLine: string;
  watermarkWord: string;
  footerLeft: string;
  footerRight: string;
  theme: PosterThemeMode;
  colorVersion: PosterColorVersion;
  accentMood: PosterAccentMood;
  // Portrait positioning & studio clarity
  portraitZoom: number;
  portraitOffsetX: number;
  portraitOffsetY: number;
  bottomFade: number;
  portraitEnhance: boolean;
  // Decorative Rings controls
  showRings: boolean;
  ringStrokeWidth: number;
  ringScale: number;
  // Movable & scalable elements
  nameOffsetX: number;
  nameOffsetY: number;
  nameScale: number;
  logoTileOffsetX: number;
  logoTileOffsetY: number;
  logoTileScale: number;
  watermarkOffsetX: number;
  watermarkOffsetY: number;
  watermarkScale: number;
  roleOffsetY: number;
  roleScale: number;
  orbsOffsetY: number;
  orbsSpreadX: number;
  footerLogoScale: number;
  showUiChips: boolean;
  uiChips: string[];
  showHeartOrbs: boolean;
  imageUrl: string;
}

export interface LoadedPosterImages {
  portrait: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  crest: HTMLImageElement | null;
}

const DEFAULT_LEAD_SKILLS = [
  "Routine Engine",
  "UI Architecture",
  "Realtime DB",
  "Mobile PWA",
];

let cachedNoisePatternCanvas: HTMLCanvasElement | null = null;
let cachedDotPatternCanvas: HTMLCanvasElement | null = null;
let cachedWeavePatternCanvas: HTMLCanvasElement | null = null;

function getWebsiteDisplayFont(): string {
  if (typeof document !== "undefined") {
    // Prefer explicit Google Fonts "Bricolage Grotesque" when loaded (matches optical size 12..96)
    for (const face of document.fonts) {
      if (
        face.status === "loaded" &&
        face.family.replace(/["']/g, "").trim().toLowerCase() === "bricolage grotesque"
      ) {
        return '"Bricolage Grotesque", system-ui, sans-serif';
      }
    }
    // Fallback to Next.js font-face family if loaded
    for (const face of document.fonts) {
      if (face.status === "loaded" && face.family.toLowerCase().includes("bricolage")) {
        const cleanFam = face.family.replace(/["']/g, "").trim();
        return `"${cleanFam}", "Bricolage Grotesque", system-ui, sans-serif`;
      }
    }
    const varFont = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-display")
      .trim();
    if (varFont) {
      return `${varFont}, "Bricolage Grotesque", system-ui, sans-serif`;
    }
  }
  return '"Bricolage Grotesque", system-ui, sans-serif';
}

function getWebsiteSansFont(): string {
  // User requested the exact website display font (Bricolage Grotesque) across name, role, skills & labels
  return getWebsiteDisplayFont();
}

function setCanvasTracking(ctx: CanvasRenderingContext2D, letterSpacing: string) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in c) {
    c.letterSpacing = letterSpacing;
  }
}

function getNoiseTile(): HTMLCanvasElement {
  if (cachedNoisePatternCanvas) return cachedNoisePatternCanvas;
  const tile = document.createElement("canvas");
  tile.width = 256;
  tile.height = 256;
  const nctx = tile.getContext("2d");
  if (nctx) {
    const imgData = nctx.createImageData(256, 256);
    const data = imgData.data;
    let seed = 1337;
    for (let y = 0; y < 256; y++) {
      // Smooth periodic brushed horizontal wave so tiling is 100% seamless
      const brushed = Math.sin((y / 256) * Math.PI * 16) * 10 + Math.cos((y / 256) * Math.PI * 6) * 14;
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const fine = (seed >>> 24) & 0xff;
        const cross = Math.sin(((x + y) / 256) * Math.PI * 12) * 8;
        const weave = ((x + y) % 4 === 0 ? 16 : 0) - ((x - y + 256) % 6 === 0 ? 14 : 0);
        const val = Math.max(0, Math.min(255, Math.round(fine * 0.68 + 38 + brushed + cross + weave)));
        data[idx] = val;
        data[idx + 1] = Math.max(0, val - 2);
        data[idx + 2] = Math.max(0, val - 6);
        data[idx + 3] = 38;
      }
    }
    nctx.putImageData(imgData, 0, 0);
  }
  cachedNoisePatternCanvas = tile;
  return tile;
}

function getMicroGridTile(): HTMLCanvasElement {
  if (cachedDotPatternCanvas) return cachedDotPatternCanvas;
  const tile = document.createElement("canvas");
  tile.width = 28;
  tile.height = 28;
  const tctx = tile.getContext("2d");
  if (tctx) {
    tctx.fillStyle = "rgba(245, 240, 230, 0.045)";
    tctx.beginPath();
    tctx.arc(14, 14, 1.15, 0, Math.PI * 2);
    tctx.fill();
  }
  cachedDotPatternCanvas = tile;
  return tile;
}

function getSilkWeaveTile(): HTMLCanvasElement {
  if (cachedWeavePatternCanvas) return cachedWeavePatternCanvas;
  const tile = document.createElement("canvas");
  tile.width = 24;
  tile.height = 24;
  const wctx = tile.getContext("2d");
  if (wctx) {
    // Visible tactile brushed dark satin weave texture
    wctx.strokeStyle = "rgba(255, 248, 232, 0.055)";
    wctx.lineWidth = 1.2;
    for (let i = -24; i <= 24; i += 8) {
      wctx.beginPath();
      wctx.moveTo(i, 24);
      wctx.lineTo(i + 24, 0);
      wctx.stroke();
    }
    wctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
    for (let i = -24; i <= 24; i += 8) {
      wctx.beginPath();
      wctx.moveTo(i, 0);
      wctx.lineTo(i + 24, 24);
      wctx.stroke();
    }
  }
  cachedWeavePatternCanvas = tile;
  return tile;
}

function toDisplayTitleCase(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (word === "&" || word.toUpperCase() === "DIU" || word.toUpperCase() === "QA" || word.toUpperCase() === "UI/UX") {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function splitNameLines(raw: string): [string, string] {
  const words = toDisplayTitleCase(raw || "Contributor")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= 1) return [words[0] || "Contributor", ""];
  if (words.length === 2) return [words[0], words[1]];
  if (words.length === 3) return [words[0], `${words[1]} ${words[2]}`];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function splitRoleLines(roleRaw: string): [string, string] {
  const clean = toDisplayTitleCase(roleRaw || "");
  const upper = clean.toUpperCase();
  if (!clean) return ["Community", "Contributor"];
  if (upper.includes("FOUNDER") && upper.includes("DEVELOPER")) {
    return ["Founder & Lead", "Developer"];
  }
  if (upper === "ADVISOR" || upper === "FACULTY ADVISOR") {
    return ["Faculty", "Advisor"];
  }
  if (upper.includes("BUG REPORTER") && upper.includes("TESTER")) {
    return ["Bug Reporter", "& Tester"];
  }
  if (clean.includes("&")) {
    const idx = clean.indexOf("&");
    const first = clean.slice(0, idx + 1).trim();
    const second = clean.slice(idx + 1).trim();
    if (first && second) return [first, second];
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) return [words[0], ""];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function cleanHandle(url?: string): string {
  if (!url || url.trim() === "#" || !url.trim()) return "";
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

/**
 * Maps a Contributor record into pre-filled 1:1 Poster Studio fields.
 */
export function contributorToPosterDraft(
  c: Partial<Contributor> | null | undefined
): ContributorPosterDraft {
  const name = (c?.name || "Mustakim Nur Salin").trim();
  const role = (c?.role || "Contributor").trim();
  const dept = (c?.department || "SWE").trim();
  const batch = (c?.batch || "").trim();
  const designation = (c?.designation || "").trim();

  const [nameLine1, nameLine2] = splitNameLines(name);
  const [roleLine1, roleLine2] = splitRoleLines(role);

  const topKicker = c?.isLead
    ? "PROJECT LEAD"
    : c?.isAdvisor
      ? "FACULTY ADVISOR"
      : "CONTRIBUTOR";

  const metaParts = [
    dept || "SWE",
    batch
      ? batch.toLowerCase().startsWith("batch")
        ? batch
        : `Batch ${batch}`
      : designation || "",
  ].filter(Boolean);

  const gh = cleanHandle(c?.githubUrl);
  const pf = cleanHandle(c?.portfolioUrl);
  const li = cleanHandle(c?.linkedinUrl);
  const handleParts = [gh, pf, li].filter(Boolean);
  const handleLine =
    handleParts.length > 0
      ? handleParts.slice(0, 2).join("  ·  ")
      : [dept || "DIU", batch ? `Batch ${batch}` : designation || "Academic Community"]
          .filter(Boolean)
          .join("  ·  ");

  const quoteLine =
    (c?.quote || c?.description || "").trim() ||
    (c?.isLead
      ? "Learn the fundamentals, build with purpose, and lead with innovation."
      : c?.isAdvisor
        ? "Guiding student builders toward clean engineering and academic excellence."
        : "Contributing live campus schedules, feedback, and tools for DIU students.");

  const uiChips =
    c?.skills && c.skills.length > 0
      ? c.skills.slice(0, 4).map((s) => s.label)
      : c?.isLead
        ? DEFAULT_LEAD_SKILLS
        : c?.isAdvisor
          ? [dept || "SWE", designation || "Faculty Mentor", "Academic Counsel"]
          : [dept || "SWE", batch ? `Batch ${batch}` : "DIU", role];

  return {
    nameLine1,
    nameLine2,
    topKicker,
    topSub: "DIUSYNC TEAM",
    metaChip: metaParts.join(" · ") || "DIU Sync · Team",
    roleLine1,
    roleLine2,
    brandTag: "DIUSync",
    quoteLine,
    handleLine,
    watermarkWord: "SYNC",
    footerLeft: "DIUSYNC COMMUNITY",
    footerRight: "ROUTINE & ACADEMIC HUB",
    theme: "signature",
    colorVersion: "website",
    accentMood: "champagne",
    portraitZoom: 1,
    portraitOffsetX: 0,
    portraitOffsetY: 0,
    bottomFade: 0.22,
    portraitEnhance: true,
    showRings: true,
    ringStrokeWidth: 16,
    ringScale: 1.0,
    nameOffsetX: -24,
    nameOffsetY: 0,
    nameScale: 1,
    logoTileOffsetX: 0,
    logoTileOffsetY: 0,
    logoTileScale: 1,
    watermarkOffsetX: 0,
    watermarkOffsetY: 0,
    watermarkScale: 1,
    roleOffsetY: 0,
    roleScale: 1,
    orbsOffsetY: 0,
    orbsSpreadX: 0,
    footerLogoScale: 1.0,
    showUiChips: true,
    uiChips,
    showHeartOrbs: true,
    imageUrl: normalizeMediaUrl(c?.imageUrl),
  };
}

export function loadPosterImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (src.startsWith("http://") || src.startsWith("https://")) {
        const proxy = new Image();
        proxy.onload = () => resolve(proxy);
        proxy.onerror = () => resolve(null);
        proxy.src = `/api/image?url=${encodeURIComponent(src)}`;
      } else {
        resolve(null);
      }
    };
    img.src =
      src.startsWith("http://") || src.startsWith("https://")
        ? `/api/image?url=${encodeURIComponent(src)}`
        : src;
  });
}

export async function preloadBrandImages(): Promise<{
  logo: HTMLImageElement | null;
  crest: HTMLImageElement | null;
}> {
  const [logo, crest] = await Promise.all([
    loadPosterImage(DIUSYNC_LOGO_DATA_URL),
    loadPosterImage("/diu_crest_color.png"),
  ]);
  return { logo, crest };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
) {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.72);
  ctx.bezierCurveTo(cx - s * 1.18, cy - s * 0.04, cx - s * 0.68, cy - s * 1.02, cx, cy - s * 0.36);
  ctx.bezierCurveTo(cx + s * 0.68, cy - s * 1.02, cx + s * 1.18, cy - s * 0.04, cx, cy + s * 0.72);
  ctx.closePath();
}

interface FullPosterColorScheme {
  bgCenter: string;
  bgMid: string;
  bgDeep: string;
  bgEdge: string;
  gridColor: string;
  wave1Highlight: string;
  wave1Mid: string;
  waveCrest: string;
  wave2Highlight: string;
  arcColor: string;
  crosshairColor: string;
  halftoneColor: string;
  ringStop0: string;
  ringStop1: string;
  ringStop2: string;
  ringStop3: string;
  ringOuterHighlight: string;
  ringInnerRail: string;
  syncStroke: string;
  syncTop: string;
  syncMid: string;
  syncBot: string;
  orbRim0: string;
  orbRim1: string;
  orbBody0: string;
  orbBody1: string;
  orbBody2: string;
  heart0: string;
  heart1: string;
  heart2: string;
  nameBg0: string;
  nameBg1: string;
  nameBg2: string;
  nameText0: string;
  nameText1: string;
  nameAccentBar: string;
  headline0: string;
  headline1: string;
  headline2: string;
  role2Fill: string;
  brandDivider: string;
  footerTop: string;
  footerMid: string;
  footerBot: string;
  footerText: string;
  footerLip: string;
  rimRgba: string;
  rimMidRgba: string;
  accentHex: string;
  pillDots: string[];
}

function getPosterColorScheme(
  version: PosterColorVersion = "champagne",
  mood: PosterAccentMood = "champagne"
): FullPosterColorScheme {
  const moodAccents = getAccentMoodPalette(mood);

  if (version === "website") {
    return {
      bgCenter: "#141b29",
      bgMid: "#0c111b",
      bgDeep: "#080b12",
      bgEdge: "#04060a",
      gridColor: "rgba(148, 163, 184, 0.045)",
      wave1Highlight: "rgba(96, 165, 250, 0.16)",
      wave1Mid: "rgba(56, 189, 248, 0.07)",
      waveCrest: "rgba(186, 230, 253, 0.08)",
      wave2Highlight: "rgba(59, 130, 246, 0.14)",
      arcColor: "rgba(148, 163, 184, 0.08)",
      crosshairColor: "rgba(148, 163, 184, 0.22)",
      halftoneColor: "#93c5fd",
      ringStop0: "rgba(241, 245, 249, 0.85)",
      ringStop1: "rgba(96, 165, 250, 0.62)",
      ringStop2: "rgba(56, 189, 248, 0.45)",
      ringStop3: "rgba(226, 232, 240, 0.78)",
      ringOuterHighlight: "rgba(248, 250, 252, 0.65)",
      ringInnerRail: "rgba(147, 197, 253, 0.30)",
      syncStroke: "rgba(147, 197, 253, 0.18)",
      syncTop: "rgba(248, 250, 252, 0.78)",
      syncMid: "rgba(96, 165, 250, 0.30)",
      syncBot: "rgba(59, 130, 246, 0.03)",
      orbRim0: "rgba(186, 230, 253, 0.65)",
      orbRim1: "rgba(59, 130, 246, 0.32)",
      orbBody0: "#334155",
      orbBody1: "#1e293b",
      orbBody2: "#090d16",
      heart0: "#ffffff",
      heart1: "#e2e8f0",
      heart2: "#93c5fd",
      nameBg0: "rgba(17, 24, 39, 0.94)",
      nameBg1: "rgba(12, 18, 30, 0.92)",
      nameBg2: "rgba(7, 10, 18, 0.92)",
      nameText0: "#f8fafc",
      nameText1: "#cbd5e1",
      nameAccentBar: mood === "champagne" ? "#3b82f6" : moodAccents.accentHex,
      headline0: "#ffffff",
      headline1: "#e2e8f0",
      headline2: "#94a3b8",
      role2Fill: "#e2e8f0",
      brandDivider: "rgba(96, 165, 250, 0.42)",
      footerTop: "#f8fafc",
      footerMid: "#f1f5f9",
      footerBot: "#e2e8f0",
      footerText: "#0f172a",
      footerLip: "rgba(255, 255, 255, 0.85)",
      rimRgba: mood === "champagne" ? "rgba(59, 130, 246, 0.18)" : moodAccents.rimRgba,
      rimMidRgba: mood === "champagne" ? "rgba(14, 165, 233, 0.065)" : moodAccents.rimMidRgba,
      accentHex: mood === "champagne" ? "#3b82f6" : moodAccents.accentHex,
      pillDots: ["#3b82f6", "#22c55e", "#eab308", "#ec4899"],
    };
  }

  return {
    bgCenter: "#232321",
    bgMid: "#141413",
    bgDeep: "#0b0b0a",
    bgEdge: "#050505",
    gridColor: "rgba(255, 250, 240, 0.032)",
    wave1Highlight: "rgba(255,252,245,0.17)",
    wave1Mid: "rgba(232,223,205,0.08)",
    waveCrest: "rgba(255, 250, 240, 0.055)",
    wave2Highlight: "rgba(255,250,240,0.14)",
    arcColor: "rgba(245, 240, 226, 0.065)",
    crosshairColor: "rgba(245, 240, 226, 0.16)",
    halftoneColor: moodAccents.accentHex,
    ringStop0: "rgba(250, 244, 232, 0.72)",
    ringStop1: "rgba(224, 213, 192, 0.45)",
    ringStop2: "rgba(182, 170, 148, 0.34)",
    ringStop3: "rgba(242, 235, 220, 0.65)",
    ringOuterHighlight: "rgba(255, 252, 245, 0.55)",
    ringInnerRail: "rgba(255, 250, 240, 0.22)",
    syncStroke: "rgba(255, 250, 240, 0.14)",
    syncTop: "rgba(248, 242, 228, 0.72)",
    syncMid: "rgba(229, 220, 203, 0.28)",
    syncBot: "rgba(229, 220, 203, 0.02)",
    orbRim0: "rgba(255, 250, 240, 0.62)",
    orbRim1: "rgba(255, 250, 240, 0.30)",
    orbBody0: "#504e49",
    orbBody1: "#292825",
    orbBody2: "#070706",
    heart0: "#ffffff",
    heart1: "#edeae2",
    heart2: "#b4aea0",
    nameBg0: "rgba(32, 31, 29, 0.92)",
    nameBg1: "rgba(22, 22, 20, 0.90)",
    nameBg2: "rgba(13, 13, 12, 0.90)",
    nameText0: "#fbf8f1",
    nameText1: "#e5dbc5",
    nameAccentBar: moodAccents.accentHex,
    headline0: "#f8f6f0",
    headline1: "#e5decb",
    headline2: "#ccc2ad",
    role2Fill: "#ebe4d4",
    brandDivider: "rgba(245, 240, 226, 0.35)",
    footerTop: "#f2ece0",
    footerMid: "#ebe3d3",
    footerBot: "#dfd6c2",
    footerText: "#141413",
    footerLip: "rgba(255, 255, 255, 0.65)",
    rimRgba: moodAccents.rimRgba,
    rimMidRgba: moodAccents.rimMidRgba,
    accentHex: moodAccents.accentHex,
    pillDots: moodAccents.pillDots,
  };
}

function getAccentMoodPalette(mood: PosterAccentMood = "champagne") {
  switch (mood) {
    case "emerald":
      return {
        rimRgba: "rgba(34, 197, 94, 0.16)",
        rimMidRgba: "rgba(16, 185, 129, 0.06)",
        accentHex: "#22c55e",
        pillDots: ["#22c55e", "#3b82f6", "#eab308", "#14b8a6"],
      };
    case "cobalt":
      return {
        rimRgba: "rgba(59, 130, 246, 0.18)",
        rimMidRgba: "rgba(14, 165, 233, 0.06)",
        accentHex: "#3b82f6",
        pillDots: ["#3b82f6", "#06b6d4", "#22c55e", "#eab308"],
      };
    case "rose":
      return {
        rimRgba: "rgba(236, 72, 153, 0.16)",
        rimMidRgba: "rgba(244, 63, 94, 0.05)",
        accentHex: "#ec4899",
        pillDots: ["#ec4899", "#f59e0b", "#3b82f6", "#22c55e"],
      };
    case "champagne":
    default:
      return {
        rimRgba: "rgba(250, 246, 236, 0.16)",
        rimMidRgba: "rgba(229, 220, 203, 0.065)",
        accentHex: "#e5dccb",
        pillDots: ["#3b82f6", "#22c55e", "#eab308", "#ec4899"],
      };
  }
}

/**
 * Multi-layered studio satin silk backdrop with architectural grid fade, spotlight beams & rim glow.
 */
function drawLuxurySilkTexture(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scheme: FullPosterColorScheme
) {
  // Rich obsidian studio base with subtle center lift
  const base = ctx.createRadialGradient(W * 0.5, H * 0.34, 40, W * 0.5, H * 0.5, 1080);
  base.addColorStop(0, scheme.bgCenter);
  base.addColorStop(0.38, scheme.bgMid);
  base.addColorStop(0.75, scheme.bgDeep);
  base.addColorStop(1, scheme.bgEdge);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  ctx.save();

  // Subtle architectural grid lines masked to studio center (editorial depth)
  ctx.save();
  ctx.strokeStyle = scheme.gridColor;
  ctx.lineWidth = 1;
  const gridStep = 72;
  for (let gx = gridStep; gx < W; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < H; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }
  // Softly fade grid edges into vignette
  const gridFade = ctx.createRadialGradient(W * 0.5, H * 0.42, 180, W * 0.5, H * 0.46, 860);
  gridFade.addColorStop(0, "rgba(0,0,0,0)");
  gridFade.addColorStop(0.7, "rgba(8,8,7,0.55)");
  gridFade.addColorStop(1, "rgba(5,5,5,0.95)");
  ctx.fillStyle = gridFade;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Flowing blurred satin cloth waves (rendered softly via offscreen blur for real cloth depth)
  const waveCanvas = document.createElement("canvas");
  waveCanvas.width = W;
  waveCanvas.height = H;
  const wctx = waveCanvas.getContext("2d");
  if (wctx) {
    // Drape fold 1
    const f1 = wctx.createLinearGradient(0, 50, W, 560);
    f1.addColorStop(0, scheme.wave1Highlight);
    f1.addColorStop(0.45, scheme.wave1Mid);
    f1.addColorStop(0.78, "rgba(18,18,16,0.36)");
    f1.addColorStop(1, "rgba(0,0,0,0.58)");
    wctx.fillStyle = f1;
    wctx.beginPath();
    wctx.moveTo(-160, 145);
    wctx.bezierCurveTo(310, -50, 880, 440, W + 180, 110);
    wctx.lineTo(W + 180, 425);
    wctx.bezierCurveTo(910, 705, 330, 215, -160, 440);
    wctx.closePath();
    wctx.fill();

    // Drape fold 2
    const f2 = wctx.createLinearGradient(0, 310, W, 790);
    f2.addColorStop(0, "rgba(0,0,0,0.62)");
    f2.addColorStop(0.5, scheme.wave2Highlight);
    f2.addColorStop(0.76, scheme.wave1Mid);
    f2.addColorStop(1, "rgba(0,0,0,0.46)");
    wctx.fillStyle = f2;
    wctx.beginPath();
    wctx.moveTo(-140, 465);
    wctx.bezierCurveTo(420, 245, 960, 735, W + 160, 380);
    wctx.lineTo(W + 160, 685);
    wctx.bezierCurveTo(890, 955, 350, 460, -140, 765);
    wctx.closePath();
    wctx.fill();

    // Drape fold 3
    const f3 = wctx.createLinearGradient(0, 640, W, 1180);
    f3.addColorStop(0, "rgba(255,250,240,0.10)");
    f3.addColorStop(0.42, "rgba(229,220,203,0.045)");
    f3.addColorStop(1, "rgba(0,0,0,0.58)");
    wctx.fillStyle = f3;
    wctx.beginPath();
    wctx.moveTo(-140, 780);
    wctx.bezierCurveTo(440, 580, 980, 990, W + 160, 660);
    wctx.lineTo(W + 160, H);
    wctx.lineTo(-140, H);
    wctx.closePath();
    wctx.fill();

    ctx.save();
    ctx.filter = "blur(16px)";
    ctx.drawImage(waveCanvas, 0, 0);
    ctx.restore();
  }

  // Crisp subtle satin crest lines
  ctx.strokeStyle = scheme.waveCrest;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-160, 147);
  ctx.bezierCurveTo(310, -48, 880, 442, W + 180, 112);
  ctx.stroke();

  // Tactile diagonal brushed silk weave + linen fiber noise across entire canvas
  const weaveTile = getSilkWeaveTile();
  const weavePat = ctx.createPattern(weaveTile, "repeat");
  if (weavePat) {
    ctx.fillStyle = weavePat;
    ctx.fillRect(0, 0, W, H);
  }

  const grainTile = getNoiseTile();
  const grainPat = ctx.createPattern(grainTile, "repeat");
  if (grainPat) {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = grainPat;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Subtle ambient center tone lift (no artificial light cone/beam)
  const rim = ctx.createRadialGradient(W * 0.49, H * 0.40, 30, W * 0.49, H * 0.40, 640);
  rim.addColorStop(0, scheme.rimMidRgba);
  rim.addColorStop(0.55, "rgba(180, 170, 152, 0.015)");
  rim.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, W, H);

  // Architectural precision compass arcs behind midground (high-craft editorial feel)
  ctx.save();
  ctx.strokeStyle = scheme.arcColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.42, 430, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.42, 540, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Subtle corner precision registration crosshairs (+)
  ctx.strokeStyle = scheme.crosshairColor;
  ctx.lineWidth = 1.25;
  const markOffset = 34;
  const markLen = 7;
  const marks: Array<[number, number]> = [
    [markOffset, markOffset],
    [W - markOffset, markOffset],
    [markOffset, H - 114],
    [W - markOffset, H - 114],
  ];
  for (const [mx, my] of marks) {
    ctx.beginPath();
    ctx.moveTo(mx - markLen, my);
    ctx.lineTo(mx + markLen, my);
    ctx.moveTo(mx, my - markLen);
    ctx.lineTo(mx, my + markLen);
    ctx.stroke();
  }
  ctx.restore();

  // Rich optical corner vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.78);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.52)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}

function drawHalftoneFlank(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  dotColor: string,
  maxAlpha = 0.24
) {
  ctx.save();
  ctx.fillStyle = dotColor;
  const step = 15;
  for (let y = cy - radius; y <= cy + radius; y += step) {
    for (let x = cx - radius; x <= cx + radius; x += step) {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > radius) continue;
      const falloff = Math.pow(1 - dist / radius, 1.35);
      if (falloff <= 0.08) continue;
      ctx.globalAlpha = falloff * maxAlpha;
      ctx.beginPath();
      ctx.arc(x, y, 1.1 + falloff * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function applyFilmGrainOverlay(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const tile = getNoiseTile();
  const pat = ctx.createPattern(tile, "repeat");
  if (!pat) return;
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Soft depth-of-field blurred 3D obsidian-glass medallion with glossy rim & pearl heart relief.
 */
function drawSculptedHeartMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tiltRad: number,
  perspectiveX = 0.88,
  scheme: FullPosterColorScheme
) {
  const pad = Math.ceil(r * 3.4);
  const off = document.createElement("canvas");
  off.width = pad;
  off.height = pad;
  const octx = off.getContext("2d");
  if (!octx) return;

  octx.save();
  octx.translate(pad / 2, pad / 2);
  octx.rotate(tiltRad);
  octx.scale(perspectiveX, 1);

  // Metallic 3D edge extrusion depth
  octx.fillStyle = "#080807";
  octx.beginPath();
  octx.arc(tiltRad < 0 ? -9 : 9, 6, r, 0, Math.PI * 2);
  octx.fill();

  // Glossy obsidian sphere body
  const orbGrad = octx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.06, 0, 0, r);
  orbGrad.addColorStop(0, scheme.orbBody0);
  orbGrad.addColorStop(0.28, scheme.orbBody1);
  orbGrad.addColorStop(0.72, "#141412");
  orbGrad.addColorStop(1, scheme.orbBody2);
  octx.fillStyle = orbGrad;
  octx.beginPath();
  octx.arc(0, 0, r, 0, Math.PI * 2);
  octx.fill();

  // Glass specular rim bevel
  const spec = octx.createLinearGradient(-r, -r, r * 0.75, r * 0.75);
  spec.addColorStop(0, scheme.orbRim0);
  spec.addColorStop(0.35, "rgba(255, 250, 240, 0.16)");
  spec.addColorStop(0.68, "rgba(255, 250, 240, 0.04)");
  spec.addColorStop(1, scheme.orbRim1);
  octx.strokeStyle = spec;
  octx.lineWidth = 3.2;
  octx.beginPath();
  octx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
  octx.stroke();

  // Inner curved smoked-glass lens reflection
  octx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  octx.lineWidth = 2;
  octx.beginPath();
  octx.arc(0, 0, r * 0.78, Math.PI * 1.12, Math.PI * 1.68);
  octx.stroke();

  // 3D satin pearl heart relief centered cleanly
  octx.shadowColor = "rgba(0,0,0,0.72)";
  octx.shadowBlur = 14;
  octx.shadowOffsetY = 5;
  const hGrad = octx.createLinearGradient(-r * 0.42, -r * 0.45, r * 0.45, r * 0.45);
  hGrad.addColorStop(0, scheme.heart0);
  hGrad.addColorStop(0.55, scheme.heart1);
  hGrad.addColorStop(1, scheme.heart2);
  octx.fillStyle = hGrad;
  drawHeartPath(octx, 0, 5, r * 1.12);
  octx.fill();
  octx.restore();

  // Foreground depth-of-field bokeh blur
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  ctx.filter = "blur(3.6px)";
  ctx.drawImage(off, cx - pad / 2, cy - pad / 2);
  ctx.restore();
}

/**
 * Architectural dual-track metallic orbital ring with fine engraved radial dial & specular bevel.
 */
function drawTexturedRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  strokeWidth: number,
  scheme: FullPosterColorScheme
) {
  ctx.save();

  // Ambient soft outer glow
  ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;

  // Translucent brushed metallic primary band
  const ringGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  ringGrad.addColorStop(0, scheme.ringStop0);
  ringGrad.addColorStop(0.38, scheme.ringStop1);
  ringGrad.addColorStop(0.72, scheme.ringStop2);
  ringGrad.addColorStop(1, scheme.ringStop3);

  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = strokeWidth;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Crisp outer catchlight arc
  ctx.strokeStyle = scheme.ringOuterHighlight;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + strokeWidth * 0.5, ry + strokeWidth * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner thin architectural orbital rail
  ctx.strokeStyle = scheme.ringInnerRail;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    Math.max(12, rx - strokeWidth * 0.85),
    Math.max(12, ry - strokeWidth * 0.85),
    0,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  // Fine watch-dial micro ticks along ring centerline
  ctx.strokeStyle = "rgba(20, 18, 15, 0.34)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([2, 10]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawSoftPortraitCutout(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  bottomFadeRatio = 0.22,
  cornerRadius = 0,
  enhance = true
) {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(dw));
  off.height = Math.max(1, Math.round(dh));
  const octx = off.getContext("2d");
  if (!octx) return;

  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  if (enhance) {
    octx.filter = "contrast(1.06) saturate(1.06) brightness(1.02)";
  }

  if (cornerRadius > 0) {
    octx.save();
    drawRoundedRectPath(octx, 0, 0, off.width, off.height, cornerRadius);
    octx.clip();
    octx.drawImage(img, 0, 0, off.width, off.height);
    octx.restore();
  } else {
    octx.drawImage(img, 0, 0, off.width, off.height);
  }
  octx.filter = "none";

  const fadeStart = Math.max(0.35, 1 - Math.max(0.08, Math.min(0.45, bottomFadeRatio)));
  octx.save();
  octx.globalCompositeOperation = "destination-in";
  const mask = octx.createLinearGradient(0, 0, 0, off.height);
  mask.addColorStop(0, "rgba(0,0,0,1)");
  mask.addColorStop(fadeStart, "rgba(0,0,0,1)");
  mask.addColorStop(0.95, "rgba(0,0,0,0.22)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  octx.fillStyle = mask;
  octx.fillRect(0, 0, off.width, off.height);
  octx.restore();

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.68)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(off, dx, dy);
  ctx.restore();
}

function drawHeroSyncWordmark(
  ctx: CanvasRenderingContext2D,
  W: number,
  word: string,
  yTop: number,
  offsetX: number,
  scaleFactor: number,
  fontFamily: string,
  scheme: FullPosterColorScheme
) {
  const cleanWord = (word || "SYNC").toUpperCase().trim();
  const fontSize = Math.round(372 * scaleFactor);
  const scaleX = 0.94;
  const scaleY = 1.54;

  const off = document.createElement("canvas");
  off.width = W;
  off.height = 860;
  const octx = off.getContext("2d");
  if (!octx) return;

  // Monumental Background Wordmark: SYNC with crisp metallic top specular bevel + echo outline
  octx.save();
  octx.textAlign = "center";
  octx.textBaseline = "top";
  octx.translate(W / 2 + offsetX, 20);
  octx.scale(scaleX, scaleY);
  octx.font = `800 ${fontSize}px ${fontFamily}`;
  setCanvasTracking(octx, "-0.045em");

  octx.strokeStyle = scheme.syncStroke;
  octx.lineWidth = 2;
  octx.strokeText(cleanWord, 0, -2);

  const grad = octx.createLinearGradient(0, 0, 0, fontSize * 1.05);
  grad.addColorStop(0, scheme.syncTop);
  grad.addColorStop(0.52, scheme.syncMid);
  grad.addColorStop(1, scheme.syncBot);
  octx.fillStyle = grad;
  octx.fillText(cleanWord, 0, 0);
  octx.restore();

  // Smooth soft linear vertical dissolve on lower half (no coarse dots)
  octx.save();
  octx.globalCompositeOperation = "destination-out";
  const fadeMask = octx.createLinearGradient(0, fontSize * scaleY * 0.42, 0, fontSize * scaleY * 1.02);
  fadeMask.addColorStop(0, "rgba(0,0,0,0)");
  fadeMask.addColorStop(0.55, "rgba(0,0,0,0.45)");
  fadeMask.addColorStop(1, "rgba(0,0,0,1)");
  octx.fillStyle = fadeMask;
  octx.fillRect(0, 0, W, off.height);
  octx.restore();

  ctx.drawImage(off, 0, yTop);
}

/**
 * Classy Movable Name Ribbon Pill using Website Typography (Bricolage Grotesque 800 + Geist)
 */
function drawClassyNamePill(
  ctx: CanvasRenderingContext2D,
  W: number,
  draft: ContributorPosterDraft,
  displayFont: string,
  sansFont: string,
  scheme: FullPosterColorScheme
) {
  ctx.save();
  const line1 = draft.nameLine1;
  const line2 = draft.nameLine2.trim();
  const hasLine2 = Boolean(line2);
  const scale = Math.max(0.75, Math.min(1.3, draft.nameScale || 1));

  let nSize = 48;
  const condX = 1.0;
  const longest = line1.length >= line2.length ? line1 : line2;
  setCanvasTracking(ctx, "-0.04em");
  while (nSize > 30) {
    ctx.font = `800 ${nSize}px ${displayFont}`;
    if (ctx.measureText(longest).width * condX <= 360) break;
    nSize -= 2;
  }

  ctx.font = `800 ${nSize}px ${displayFont}`;
  setCanvasTracking(ctx, "-0.04em");
  const w1 = ctx.measureText(line1).width * condX;
  const w2 = hasLine2 ? ctx.measureText(line2).width * condX : 0;

  const padX = 24;
  const padY = 15;
  const rowH = Math.round(nSize * 0.98);
  const pillW1 = w1 + padX * 2;
  const pillW2 = hasLine2 ? w2 + padX * 2 : 0;
  const boxW = Math.max(pillW1, pillW2);
  const boxH = hasLine2 ? padY * 2 + rowH * 2 + 4 : padY * 2 + rowH;

  const rightMargin = 54;
  const anchorX = W - rightMargin - boxW + (draft.nameOffsetX || 0);
  const anchorY = 232 + (draft.nameOffsetY || 0);

  ctx.translate(anchorX + boxW / 2, anchorY + boxH / 2);
  ctx.scale(scale, scale);
  ctx.translate(-boxW / 2, -boxH / 2);

  // Frosted dark obsidian card with depth shadow
  ctx.shadowColor = "rgba(0,0,0,0.82)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  const pillGrad = ctx.createLinearGradient(0, 0, boxW, boxH);
  pillGrad.addColorStop(0, scheme.nameBg0);
  pillGrad.addColorStop(0.55, scheme.nameBg1);
  pillGrad.addColorStop(1, scheme.nameBg2);
  ctx.fillStyle = pillGrad;
  drawRoundedRectPath(ctx, 0, 0, boxW, boxH, 18);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtle top glass reflection sheen inside Name Card
  const topSheen = ctx.createLinearGradient(0, 0, 0, boxH * 0.55);
  topSheen.addColorStop(0, "rgba(255, 250, 240, 0.08)");
  topSheen.addColorStop(1, "rgba(255, 250, 240, 0)");
  ctx.fillStyle = topSheen;
  drawRoundedRectPath(ctx, 1, 1, boxW - 2, boxH * 0.55, [17, 17, 6, 6]);
  ctx.fill();

  // Top-left luminous rim border
  const borderGrad = ctx.createLinearGradient(0, 0, boxW, boxH);
  borderGrad.addColorStop(0, "rgba(247, 241, 228, 0.42)");
  borderGrad.addColorStop(0.5, "rgba(247, 241, 228, 0.14)");
  borderGrad.addColorStop(1, "rgba(247, 241, 228, 0.26)");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 1.4;
  drawRoundedRectPath(ctx, 0, 0, boxW, boxH, 18);
  ctx.stroke();

  // Subtle accent bar on left edge of Name Card
  ctx.fillStyle = scheme.nameAccentBar;
  drawRoundedRectPath(ctx, 10, 14, 4, boxH - 28, 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const nameTextGrad = ctx.createLinearGradient(0, padY, 0, boxH - padY);
  nameTextGrad.addColorStop(0, scheme.nameText0);
  nameTextGrad.addColorStop(1, scheme.nameText1);
  ctx.fillStyle = nameTextGrad;
  ctx.font = `800 ${nSize}px ${displayFont}`;

  ctx.save();
  ctx.translate(padX + 4, padY);
  setCanvasTracking(ctx, "-0.04em");
  ctx.fillText(line1, 0, 0);
  if (hasLine2) {
    ctx.fillText(line2, 0, rowH + 2);
  }
  ctx.restore();

  // Sleek minimal DIUSync Website Pill tucked neatly flush underneath the name ribbon
  ctx.font = `700 13.5px ${sansFont}`;
  setCanvasTracking(ctx, "-0.02em");
  const chipTxt = draft.metaChip;
  const chipW = ctx.measureText(chipTxt).width + 44;
  const chipY = boxH + 10;
  const chipX = boxW - chipW;

  ctx.fillStyle = "rgba(20, 20, 19, 0.90)";
  drawRoundedRectPath(ctx, chipX, chipY, chipW, 29, 14.5);
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 243, 240, 0.18)";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(chipX + 16, chipY + 14.5, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f3f3f0";
  ctx.textBaseline = "middle";
  ctx.fillText(chipTxt, chipX + 27, chipY + 14.5);
  ctx.restore();
}

/**
 * Renders Transparent-Background Footer Logos with Adjustable Scale
 */
function drawFooterLogos(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  images: LoadedPosterImages
) {
  const s = Math.max(0.55, Math.min(1.75, scale || 1));
  const diuSize = Math.round(52 * s);
  const crestSize = Math.round(52 * s);
  const gap = Math.round(14 * s);

  const totalW = diuSize + crestSize + gap;
  const startX = centerX - totalW / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.16)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;

  if (images.logo) {
    ctx.drawImage(images.logo, startX, centerY - diuSize / 2, diuSize, diuSize);
  }
  if (images.crest) {
    ctx.drawImage(
      images.crest,
      startX + diuSize + gap,
      centerY - crestSize / 2,
      crestSize,
      crestSize
    );
  }
  ctx.restore();
}

/**
 * Subtle editorial frame border & corner accent ticks
 */
function drawCornerHairlines(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.save();
  ctx.strokeStyle = "rgba(243, 237, 224, 0.085)";
  ctx.lineWidth = 1.25;
  drawRoundedRectPath(ctx, 20, 20, W - 40, H - 40, 22);
  ctx.stroke();
  ctx.restore();
}

/**
 * Flagship Obsidian Silk Signature Poster (Only Template)
 */
function renderSignaturePoster(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  draft: ContributorPosterDraft,
  images: LoadedPosterImages
) {
  const displayFont = getWebsiteDisplayFont();
  const sansFont = getWebsiteSansFont();
  const scheme = getPosterColorScheme(draft.colorVersion || "website", draft.accentMood);

  drawLuxurySilkTexture(ctx, W, H, scheme);
  drawHalftoneFlank(ctx, 130, 440, 260, scheme.halftoneColor, 0.22);
  drawHalftoneFlank(ctx, W - 130, 490, 260, scheme.halftoneColor, 0.22);

  // Top sculpted orbital ring
  const ringScale = Math.max(0.55, Math.min(1.5, draft.ringScale ?? 1));
  const ringWidth = Math.max(6, Math.min(48, draft.ringStrokeWidth ?? 16));
  if (draft.showRings !== false) {
    drawTexturedRing(ctx, W * 0.49, -18, 250 * ringScale, 174 * ringScale, ringWidth, scheme);
  }

  // Monumental Single Background Wordmark: SYNC in Website Header Font (Bricolage Grotesque)
  drawHeroSyncWordmark(
    ctx,
    W,
    draft.watermarkWord || "SYNC",
    165 + (draft.watermarkOffsetY || 0),
    draft.watermarkOffsetX || 0,
    draft.watermarkScale || 1,
    displayFont,
    scheme
  );

  // Crisp Sculpted 3D Glossy Heart Medallions (movable vertically & horizontally spreadable)
  if (draft.showHeartOrbs) {
    const spread = draft.orbsSpreadX || 0;
    const orbY = draft.orbsOffsetY || 0;
    drawSculptedHeartMedallion(ctx, 44 + spread, 748 + orbY, 82, -0.24, 0.88, scheme);
    drawSculptedHeartMedallion(ctx, W - 42 - spread, 738 + orbY, 90, 0.26, 0.88, scheme);
  }

  // Left Floating DIUSync App Tile (movable & scalable)
  ctx.save();
  const tileX = 176 + (draft.logoTileOffsetX || 0);
  const tileY = 412 + (draft.logoTileOffsetY || 0);
  const tileScale = Math.max(0.65, Math.min(1.45, draft.logoTileScale || 1));
  ctx.translate(tileX, tileY);
  ctx.scale(tileScale, tileScale);
  ctx.rotate(-0.055);

  // Subtle ambient glow behind app tile matching mood
  const tileGlow = ctx.createRadialGradient(0, 0, 16, 0, 0, 130);
  tileGlow.addColorStop(0, scheme.rimRgba);
  tileGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = tileGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = "rgba(0,0,0,0.88)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;

  const tileGrad = ctx.createLinearGradient(-84, -84, 84, 84);
  tileGrad.addColorStop(0, scheme.orbBody0);
  tileGrad.addColorStop(0.55, scheme.orbBody1);
  tileGrad.addColorStop(1, scheme.orbBody2);
  ctx.fillStyle = tileGrad;
  drawRoundedRectPath(ctx, -84, -84, 168, 168, 36);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const tileStroke = ctx.createLinearGradient(-84, -84, 84, 84);
  tileStroke.addColorStop(0, "rgba(255,250,240,0.52)");
  tileStroke.addColorStop(0.5, "rgba(255,250,240,0.14)");
  tileStroke.addColorStop(1, "rgba(255,250,240,0.26)");
  ctx.strokeStyle = tileStroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (images.logo) ctx.drawImage(images.logo, -60, -60, 120, 120);

  // Subtle top specular glass reflection inside App Tile
  const tileGlass = ctx.createLinearGradient(-84, -84, 84, 24);
  tileGlass.addColorStop(0, "rgba(255, 255, 255, 0.14)");
  tileGlass.addColorStop(0.55, "rgba(255, 255, 255, 0.02)");
  tileGlass.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = tileGlass;
  drawRoundedRectPath(ctx, -83, -83, 166, 92, [35, 35, 16, 16]);
  ctx.fill();
  ctx.restore();

  // Foreground Subject Portrait Cutout
  if (images.portrait) {
    const pImg = images.portrait;
    const baseWidth = 770 * draft.portraitZoom;
    const aspect = pImg.height / Math.max(1, pImg.width);
    const drawW = Math.round(baseWidth);
    const drawH = Math.round(baseWidth * aspect);
    const drawX = Math.round(W / 2 - drawW / 2 - 20 + draft.portraitOffsetX);
    const drawY = Math.round(100 + draft.portraitOffsetY);
    const isLikelyUncutSquare = Math.abs(aspect - 1) < 0.08 && pImg.width >= 280;
    drawSoftPortraitCutout(
      ctx,
      pImg,
      drawX,
      drawY,
      drawW,
      drawH,
      draft.bottomFade,
      isLikelyUncutSquare ? 36 : 0,
      draft.portraitEnhance !== false
    );
  }

  // Velvet Lower Scrim (5-stop ultra-smooth studio melt)
  const scrimGrad = ctx.createLinearGradient(0, 740, 0, H);
  scrimGrad.addColorStop(0, "rgba(8,10,14,0)");
  scrimGrad.addColorStop(0.22, "rgba(8,10,14,0.45)");
  scrimGrad.addColorStop(0.45, "rgba(8,10,14,0.84)");
  scrimGrad.addColorStop(0.70, "rgba(8,10,14,0.97)");
  scrimGrad.addColorStop(1, scheme.bgEdge);
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, 740, W, H - 740);

  // Corner Sculpted Rings over Scrim (bottom-left & bottom-right corners)
  if (draft.showRings !== false) {
    drawTexturedRing(ctx, 50, H - 62, 232 * ringScale, 232 * ringScale, ringWidth, scheme);
    drawTexturedRing(ctx, W - 50, H - 62, 232 * ringScale, 232 * ringScale, ringWidth, scheme);
  }

  // Classy Movable Name Ribbon Pill using Website Font
  drawClassyNamePill(ctx, W, draft, displayFont, sansFont, scheme);

  // Top Corner Labels & Website Status Badge (Geist)
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  // Subtle accent micro-bar beside top-left kicker
  ctx.fillStyle = scheme.accentHex;
  drawRoundedRectPath(ctx, 56, 51, 3.5, 36, 2);
  ctx.fill();

  ctx.fillStyle = "#f7f4ed";
  ctx.font = `700 18px ${sansFont}`;
  ctx.fillText(draft.topKicker, 68, 48);
  ctx.fillStyle = "#a3a199";
  ctx.font = `600 15px ${sansFont}`;
  ctx.fillText(draft.topSub, 68, 73);

  ctx.font = `600 15.5px ${sansFont}`;
  const bW = ctx.measureText("diusync.com").width + 58;
  const bX = W - 56 - bW;
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "rgba(18, 18, 17, 0.92)";
  drawRoundedRectPath(ctx, bX, 46, bW, 40, 20);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(243, 243, 240, 0.18)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Pulsing halo + crisp emerald dot
  ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
  ctx.beginPath();
  ctx.arc(bX + 21, 66, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(bX + 21, 66, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f3f3f0";
  ctx.textBaseline = "middle";
  ctx.fillText("diusync.com", bX + 35, 66);
  ctx.restore();

  // Bottom Headline Block (Bricolage Grotesque 800 + Geist UI Pills — movable & scalable!)
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  const roleScale = Math.max(0.75, Math.min(1.25, draft.roleScale || 1));
  const hasRole2 = Boolean(draft.roleLine2.trim());
  const hasChips = draft.showUiChips && draft.uiChips.length > 0;
  const baseAnchor = hasChips ? 1014 : 1046;
  const topAnchor = baseAnchor + (draft.roleOffsetY || 0);

  let r1Size = Math.round(104 * roleScale);
  setCanvasTracking(ctx, "-0.045em");
  while (r1Size > 56) {
    ctx.font = `800 ${r1Size}px ${displayFont}`;
    if (ctx.measureText(draft.roleLine1).width <= 1280) break;
    r1Size -= 4;
  }
  const titleGrad = ctx.createLinearGradient(0, topAnchor, 0, topAnchor + r1Size * 1.45);
  titleGrad.addColorStop(0, scheme.headline0);
  titleGrad.addColorStop(0.7, scheme.headline1);
  titleGrad.addColorStop(1, scheme.headline2);

  ctx.shadowColor = "rgba(0,0,0,0.92)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = titleGrad;
  ctx.fillText(draft.roleLine1, W / 2, topAnchor);

  let yPos = topAnchor + r1Size * 0.96;
  if (hasRole2) {
    let r2Size = Math.round(70 * roleScale);
    while (r2Size > 40) {
      ctx.font = `800 ${r2Size}px ${displayFont}`;
      if (ctx.measureText(draft.roleLine2).width <= 1220) break;
      r2Size -= 2;
    }
    ctx.fillStyle = scheme.role2Fill;
    ctx.fillText(draft.roleLine2, W / 2, yPos);
    yPos += r2Size * 1.04;
  }

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.font = `800 ${Math.round(36 * roleScale)}px ${displayFont}`;
  ctx.fillStyle = scheme.headline0;
  const brandLabel = draft.brandTag || "DIUSync";
  const brandW = ctx.measureText(brandLabel).width;
  const brandCenterY = yPos + Math.round(22 * roleScale);

  // Subtle architectural hairlines flanking DIUSync brand wordmark
  const lineSpan = 56;
  const lineGap = 20;
  const leftLineGrad = ctx.createLinearGradient(
    W / 2 - brandW / 2 - lineGap - lineSpan,
    brandCenterY,
    W / 2 - brandW / 2 - lineGap,
    brandCenterY
  );
  leftLineGrad.addColorStop(0, "rgba(245, 240, 226, 0)");
  leftLineGrad.addColorStop(1, scheme.brandDivider);
  ctx.strokeStyle = leftLineGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(W / 2 - brandW / 2 - lineGap - lineSpan, brandCenterY);
  ctx.lineTo(W / 2 - brandW / 2 - lineGap, brandCenterY);
  ctx.stroke();

  const rightLineGrad = ctx.createLinearGradient(
    W / 2 + brandW / 2 + lineGap,
    brandCenterY,
    W / 2 + brandW / 2 + lineGap + lineSpan,
    brandCenterY
  );
  rightLineGrad.addColorStop(0, scheme.brandDivider);
  rightLineGrad.addColorStop(1, "rgba(245, 240, 226, 0)");
  ctx.strokeStyle = rightLineGrad;
  ctx.beginPath();
  ctx.moveTo(W / 2 + brandW / 2 + lineGap, brandCenterY);
  ctx.lineTo(W / 2 + brandW / 2 + lineGap + lineSpan, brandCenterY);
  ctx.stroke();

  ctx.fillText(brandLabel, W / 2, yPos + 4);
  yPos += Math.round(48 * roleScale);

  if (hasChips) {
    const chips = draft.uiChips.slice(0, 4);
    ctx.font = `700 14px ${sansFont}`;
    setCanvasTracking(ctx, "-0.02em");
    const gap = 10;
    const widths = chips.map((label) => ctx.measureText(label).width + 46);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);
    let cx = W / 2 - totalW / 2;
    const chipY = yPos + 4;
    for (let i = 0; i < chips.length; i++) {
      const cw = widths[i];
      ctx.fillStyle = scheme.nameBg1;
      drawRoundedRectPath(ctx, cx, chipY, cw, 31, 15.5);
      ctx.fill();
      ctx.strokeStyle = scheme.ringInnerRail;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // DIU Sync signature colored dot inside each pill
      ctx.fillStyle = scheme.pillDots[i % scheme.pillDots.length];
      ctx.beginPath();
      ctx.arc(cx + 16, chipY + 15.5, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f3f3f0";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(chips[i], cx + 27, chipY + 15.5);
      cx += cw + gap;
    }
  }
  ctx.restore();

  drawCornerHairlines(ctx, W, H);
  applyFilmGrainOverlay(ctx, W, H);

  // Polished Footer Bar with Transparent-BG Resizable Logos
  const barH = Math.max(82, Math.round(78 + (draft.footerLogoScale - 1) * 28));
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.52)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = -6;
  const barGrad = ctx.createLinearGradient(0, H - barH, 0, H);
  barGrad.addColorStop(0, scheme.footerTop);
  barGrad.addColorStop(0.5, scheme.footerMid);
  barGrad.addColorStop(1, scheme.footerBot);
  ctx.fillStyle = barGrad;
  drawRoundedRectPath(ctx, 0, H - barH, W, barH, [26, 26, 0, 0]);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtle paper grain inside footer bar
  const footerGrain = getNoiseTile();
  const footerGrainPat = ctx.createPattern(footerGrain, "repeat");
  if (footerGrainPat) {
    ctx.save();
    drawRoundedRectPath(ctx, 0, H - barH, W, barH, [26, 26, 0, 0]);
    ctx.clip();
    ctx.globalAlpha = 0.25;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = footerGrainPat;
    ctx.fillRect(0, H - barH, W, barH);
    ctx.restore();
  }

  // Top highlight lip on footer bar
  ctx.strokeStyle = scheme.footerLip;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, H - barH + 1);
  ctx.lineTo(W - 26, H - barH + 1);
  ctx.stroke();

  ctx.fillStyle = scheme.footerText;
  ctx.font = `700 18.5px ${sansFont}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(draft.footerLeft, 56, H - barH / 2);
  ctx.textAlign = "right";
  ctx.fillText(draft.footerRight, W - 56, H - barH / 2);

  drawFooterLogos(ctx, W / 2, H - barH / 2, draft.footerLogoScale, images);
  ctx.restore();
}

/**
 * Simple canvas-coordinate hit detection so clicking on the live preview automatically selects the right layer to drag.
 */
export function hitTestPosterLayer(
  canvasX: number,
  canvasY: number,
  draft: ContributorPosterDraft
): DraggablePosterLayer {
  const W = 1440;
  const nameX = W - 54 - 380 + (draft.nameOffsetX || 0);
  const nameY = 232 + (draft.nameOffsetY || 0);
  if (
    canvasX >= nameX - 40 &&
    canvasX <= W - 20 &&
    canvasY >= nameY - 20 &&
    canvasY <= nameY + 210
  ) {
    return "name";
  }

  const tileX = 176 + (draft.logoTileOffsetX || 0);
  const tileY = 412 + (draft.logoTileOffsetY || 0);
  if (Math.hypot(canvasX - tileX, canvasY - tileY) <= 110 * (draft.logoTileScale || 1)) {
    return "logoTile";
  }

  if (draft.showHeartOrbs) {
    const spread = draft.orbsSpreadX || 0;
    const orbY = draft.orbsOffsetY || 0;
    if (
      Math.hypot(canvasX - (44 + spread), canvasY - (748 + orbY)) <= 95 ||
      Math.hypot(canvasX - (W - 42 - spread), canvasY - (738 + orbY)) <= 105
    ) {
      return "orbs";
    }
  }

  if (canvasY >= 975 + (draft.roleOffsetY || 0)) {
    return "role";
  }

  if (canvasY < 260 && canvasX > 360 && canvasX < 1080) {
    return "watermark";
  }

  return "portrait";
}

/**
 * Upscales the contributor portrait 2x with high-quality resampling & edge-preserving clarity sharpening.
 */
export function upscalePortraitImage(img: HTMLImageElement): Promise<string> {
  return new Promise((resolve, reject) => {
    const srcW = Math.max(1, img.naturalWidth || img.width);
    const srcH = Math.max(1, img.naturalHeight || img.height);
    const maxDim = 2400;
    const scale = Math.min(2, maxDim / Math.max(srcW, srcH));
    const dstW = Math.max(srcW, Math.round(srcW * scale));
    const dstH = Math.max(srcH, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas context unavailable"));
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, dstW, dstH);

    try {
      const imageData = ctx.getImageData(0, 0, dstW, dstH);
      const src = new Uint8ClampedArray(imageData.data);
      const dst = imageData.data;
      const strength = 0.28;

      for (let y = 1; y < dstH - 1; y++) {
        const row = y * dstW;
        for (let x = 1; x < dstW - 1; x++) {
          const idx = (row + x) * 4;
          const alpha = src[idx + 3];
          if (alpha < 10) continue;

          const top = ((y - 1) * dstW + x) * 4;
          const bot = ((y + 1) * dstW + x) * 4;
          const left = (row + x - 1) * 4;
          const right = (row + x + 1) * 4;

          for (let c = 0; c < 3; c++) {
            const center = src[idx + c];
            const blur =
              (src[top + c] + src[bot + c] + src[left + c] + src[right + c]) * 0.25;
            dst[idx + c] = Math.max(0, Math.min(255, Math.round(center + (center - blur) * strength)));
          }
        }
      }
      ctx.putImageData(imageData, 0, 0);
    } catch {
      // Fallback safely to pure 2x high-quality bicubic upscale if pixel read is restricted
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to export upscaled portrait"));
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      "image/png",
      1
    );
  });
}

/**
 * Renders the 1:1 square contributor photocard at 1440x1440 (or 2160x2160 Ultra HD).
 */
export function renderContributorCardToCanvas(
  canvas: HTMLCanvasElement,
  draft: ContributorPosterDraft,
  images: LoadedPosterImages,
  outputSize: 1440 | 2160 = 1440
) {
  const W = 1440;
  const H = 1440;
  if (canvas.width !== outputSize) canvas.width = outputSize;
  if (canvas.height !== outputSize) canvas.height = outputSize;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  if (outputSize !== W) {
    const ratio = outputSize / W;
    ctx.scale(ratio, ratio);
  }
  renderSignaturePoster(ctx, W, H, draft, images);
  ctx.restore();
}
