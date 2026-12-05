import type { Contributor } from "@/lib/types";
import { normalizeMediaUrl } from "@/lib/utils";

export interface PosterConfig {
  topLeftLine1: string;
  topLeftLine2: string;
  topRight: string;
  nameTop: string;
  nameBot: string;
  roleTop: string;
  roleBot: string;
  orgLabel: string;
  watermarkText: string;
  websiteLabel: string;
  websiteValue: string;
  websiteHref: string;
  ctaLabel: string;
  ctaValue: string;
  ctaHref: string;
  centerTitle: string;
  centerSub: string;
  footerLeft: string;
  footerRight: string;
  portraitScale: number;
  portraitOffsetX: number;
  portraitOffsetY: number;
}

export const DEFAULT_POSTER_CONFIG: PosterConfig = {
  topLeftLine1: "CONTRIBUTOR",
  topLeftLine2: "DIUSYNC TEAM",
  topRight: "DIUSYNC",
  nameTop: "MUSTAKIM",
  nameBot: "NUR SALIN",
  roleTop: "FOUNDER & LEAD",
  roleBot: "DEVELOPER",
  orgLabel: "DIUSync",
  watermarkText: "SYNC",
  websiteLabel: "VISIT WEBSITE",
  websiteValue: "diusync.com",
  websiteHref: "https://diusync.com",
  ctaLabel: "JOIN US ON",
  ctaValue: "Telegram Group",
  ctaHref: "https://t.me/diusync",
  centerTitle: "DIUSYNC",
  centerSub: "RESOURCES BANK",
  footerLeft: "DIUSYNC COMMUNITY",
  footerRight: "ROUTINE & ACADEMIC HUB",
  portraitScale: 1,
  portraitOffsetX: 0,
  portraitOffsetY: 0,
};

/**
 * Splits a full contributor name cleanly into top & bottom pill lines
 * while stripping common honorific prefixes when 3+ tokens exist.
 */
function splitContributorName(rawName: string): { nameTop: string; nameBot: string } {
  const cleaned = rawName.trim().replace(/\s+/g, " ");
  if (!cleaned) return { nameTop: "TEAM", nameBot: "MEMBER" };

  let words = cleaned.split(" ").filter(Boolean);
  if (
    words.length >= 3 &&
    /^(md\.?|mr\.?|ms\.?|mrs\.?|dr\.?|prof\.?)$/i.test(words[0])
  ) {
    words = words.slice(1);
  }

  if (words.length === 1) {
    return { nameTop: "", nameBot: words[0].toUpperCase() };
  }
  if (words.length === 2) {
    return { nameTop: words[0].toUpperCase(), nameBot: words[1].toUpperCase() };
  }
  return {
    nameTop: words[0].toUpperCase(),
    nameBot: words.slice(1).join(" ").toUpperCase(),
  };
}

/**
 * Splits a contributor role string cleanly into headline line 1 and line 2.
 */
function splitContributorRole(
  rawRole: string,
  fallbackSub?: string
): { roleTop: string; roleBot: string } {
  const cleaned = rawRole.trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return {
      roleTop: "DIUSYNC",
      roleBot: (fallbackSub || "CONTRIBUTOR").toUpperCase(),
    };
  }

  // Prefer breaking cleanly before a final role noun (e.g. "Founder & Lead Developer")
  if (cleaned.includes("/")) {
    const parts = cleaned
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      return {
        roleTop: parts[0].toUpperCase(),
        roleBot: parts.slice(1).join(" / ").toUpperCase(),
      };
    }
  }

  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 1) {
    return {
      roleTop: (fallbackSub || "CORE").toUpperCase(),
      roleBot: words[0].toUpperCase(),
    };
  }
  if (words.length === 2) {
    return {
      roleTop: words[0].toUpperCase(),
      roleBot: words[1].toUpperCase(),
    };
  }
  return {
    roleTop: words.slice(0, -1).join(" ").toUpperCase(),
    roleBot: words[words.length - 1].toUpperCase(),
  };
}

/**
 * Converts a Firestore/RTDB Contributor record into a pre-filled PosterConfig
 * matching the 1:1 DIUSync Contributor Card template.
 */
export function contributorToPosterConfig(contributor: Contributor): PosterConfig {
  const { nameTop, nameBot } = splitContributorName(contributor.name || "");
  const { roleTop, roleBot } = splitContributorRole(
    contributor.role || "",
    contributor.designation || (contributor.isAdvisor ? "Faculty" : "Core")
  );

  const rawPortfolio = (contributor.portfolioUrl || "").trim();
  let websiteValue = "diusync.com";
  let websiteHref = "https://diusync.com";
  if (rawPortfolio) {
    websiteHref = /^https?:\/\//i.test(rawPortfolio)
      ? rawPortfolio
      : `https://${rawPortfolio}`;
    websiteValue = websiteHref
      .replace(/^https?:\/\/(www\.)?/i, "")
      .replace(/\/+$/, "");
  }

  const topLeftLine1 = contributor.isAdvisor
    ? "FACULTY ADVISOR"
    : contributor.isLead
      ? "CORE LEAD"
      : "CONTRIBUTOR";

  const deptBatch = [
    contributor.department?.trim(),
    contributor.batch?.trim() ? `Batch ${contributor.batch.trim()}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    ...DEFAULT_POSTER_CONFIG,
    topLeftLine1,
    topLeftLine2: "DIUSYNC TEAM",
    nameTop,
    nameBot,
    roleTop,
    roleBot,
    orgLabel: deptBatch ? `DIUSync · ${deptBatch}` : "DIUSync",
    websiteValue,
    websiteHref,
  };
}

/**
 * Resolves safe same-origin or CORS-enabled candidate URLs for a contributor image.
 */
export function resolveContributorPhotoCandidates(imageUrl?: string): string[] {
  const trimmed = (imageUrl || "").trim();
  if (!trimmed) return [];

  const candidates: string[] = [];
  const normalized = normalizeMediaUrl(trimmed);
  if (normalized) candidates.push(normalized);

  if (normalized.startsWith("/image/")) {
    const filename = normalized.replace("/image/", "");
    const parts = filename.split(".");
    const id = parts[0];
    const ext = parts[1] || "jpg";
    if (id && id.length <= 16 && !id.startsWith("community_")) {
      const ibbUrl = `https://i.ibb.co/${id}/image.${ext}`;
      candidates.push(`/api/image?url=${encodeURIComponent(ibbUrl)}`);
    }
  } else if (/^https?:\/\//i.test(trimmed)) {
    candidates.push(`/api/image?url=${encodeURIComponent(trimmed)}`);
    candidates.push(trimmed);
  }

  return Array.from(new Set(candidates));
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image data"));
    reader.readAsDataURL(blob);
  });
}

export async function fetchImageAsBlob(url: string): Promise<Blob> {
  const candidates = url.startsWith("data:") || url.startsWith("blob:")
    ? [url]
    : resolveContributorPhotoCandidates(url);

  let lastError: unknown = null;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { cache: "no-store" });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("svg") && candidate.startsWith("/image/")) {
        // Fallback response returned an SVG placeholder; try direct proxy next
        continue;
      }
      const blob = await res.blob();
      if (blob.size > 0) return blob;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Could not load contributor photo");
}

export async function urlToDataUrl(url: string): Promise<string> {
  const blob = await fetchImageAsBlob(url);
  return blobToDataUrl(blob);
}

/**
 * Post-processes any portrait cutout PNG on canvas:
 * 1) Auto-crops excessive outer transparent padding around the subject.
 * 2) Applies a soft linear alpha fade at the bottom 15% edge so chest/waist
 *    portraits blend smoothly behind "FOUNDER & LEAD" without hard crop seams.
 */
export async function applyPortraitWaistFade(
  blob: Blob,
  bottomFadeRatio = 0.16
): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode cutout image"));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return blobToDataUrl(blob);

    const scanCanvas = document.createElement("canvas");
    scanCanvas.width = w;
    scanCanvas.height = h;
    const sCtx = scanCanvas.getContext("2d");
    if (!sCtx) return blobToDataUrl(blob);

    sCtx.drawImage(img, 0, 0, w, h);
    const { data } = sCtx.getImageData(0, 0, w, h);

    // Find tight opaque bounding box (alpha > 16)
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      return blobToDataUrl(blob);
    }

    // Small breathing margin around hair & shoulders, flush to bottom subject edge
    const padX = Math.round((maxX - minX + 1) * 0.04);
    const padTop = Math.round((maxY - minY + 1) * 0.03);
    const sx = Math.max(0, minX - padX);
    const sy = Math.max(0, minY - padTop);
    const sw = Math.min(w - sx, maxX - minX + 1 + padX * 2);
    const sh = Math.min(h - sy, maxY - minY + 1 + padTop);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = sw;
    outCanvas.height = sh;
    const oCtx = outCanvas.getContext("2d");
    if (!oCtx) return blobToDataUrl(blob);

    oCtx.drawImage(scanCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    // Apply soft destination-in fade across the bottom band
    oCtx.globalCompositeOperation = "destination-in";
    const fadeGrad = oCtx.createLinearGradient(0, sh * (1 - bottomFadeRatio), 0, sh);
    fadeGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
    fadeGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    oCtx.fillStyle = fadeGrad;
    oCtx.fillRect(0, 0, sw, sh);
    oCtx.globalCompositeOperation = "source-over";

    return outCanvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Runs client-side AI background removal using @imgly/background-removal,
 * then trims & applies bottom waist fade for seamless poster compositing.
 */
export async function removeContributorBackground(
  source: string | File,
  onProgress?: (pct: number, stage: string) => void
): Promise<string> {
  const inputBlob =
    typeof source === "string" ? await fetchImageAsBlob(source) : source;

  onProgress?.(5, "Loading AI cutout model...");

  const { removeBackground } = await import("@imgly/background-removal");
  const resultBlob = await removeBackground(inputBlob, {
    output: {
      format: "image/png",
      quality: 0.95,
    },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress || !total) return;
      const pct = Math.min(95, Math.max(8, Math.round((current / total) * 100)));
      const stage = key.includes("fetch")
        ? `Downloading model (${pct}%)...`
        : `Removing background (${pct}%)...`;
      onProgress(pct, stage);
    },
  });

  onProgress?.(98, "Polishing edges...");
  const finalUri = await applyPortraitWaistFade(resultBlob);
  onProgress?.(100, "Done");
  return finalUri;
}

function escapeHtml(text: string): string {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generates the exact 1:1 standalone 764x1024 HTML file matching
 * diusync-contributor-card.html with the selected contributor's cutout & details.
 */
export function buildContributorPosterHtml(
  config: PosterConfig,
  assets: {
    portraitDataUrl: string;
    diusyncLogoUri: string;
    diuCrestUri: string;
  }
): string {
  const safeTitle = escapeHtml(
    [config.nameTop, config.nameBot].filter(Boolean).join(" ") || "DIUSync Contributor"
  );
  const scale = Number.isFinite(config.portraitScale) ? config.portraitScale : 1;
  const tx = Number.isFinite(config.portraitOffsetX) ? config.portraitOffsetX : 0;
  const ty = Number.isFinite(config.portraitOffsetY) ? config.portraitOffsetY : 0;

  const portraitBlock = assets.portraitDataUrl
    ? `<img class="portrait-img" src="${assets.portraitDataUrl}" alt="${safeTitle}" style="transform: translate(${tx}px, ${ty}px) scale(${scale}); transform-origin: bottom center;" />`
    : `<div class="portrait-fallback">${escapeHtml(
        `${config.nameTop.slice(0, 1)}${config.nameBot.slice(0, 1)}` || "DS"
      )}</div>`;

  const topPillHtml = config.nameTop.trim()
    ? `<div class="name-pill top">${escapeHtml(config.nameTop)}</div>`
    : "";
  const botPillHtml = config.nameBot.trim()
    ? `<div class="name-pill bot">${escapeHtml(config.nameBot)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} – ${escapeHtml(config.roleTop)} ${escapeHtml(config.roleBot)} | DIUSync</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Grenze:wght@800;900&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --cream: #dfd2be;
      --cream-bright: #f2e5cf;
      --cream-muted: #c7b8a3;
      --footer-bg-top: #ccb9a6;
      --footer-bg-bot: #c3ae97;
      --ink-dark: #191715;
    }

    html, body {
      min-height: 100vh;
      background: #070708;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Montserrat', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .poster {
      position: relative;
      width: 764px;
      height: 1024px;
      overflow: hidden;
      background: #0d0d0e;
      box-shadow: 0 30px 90px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06);
      flex: none;
      user-select: none;
    }

    .bg-drape {
      position: absolute;
      inset: 0;
      z-index: 1;
      background:
        radial-gradient(ellipse 66% 52% at 50% 42%, rgba(52, 52, 56, 0.36) 0%, rgba(13, 13, 15, 0.92) 72%, #080809 100%),
        linear-gradient(128deg, #1b1b1e 0%, #0a0a0b 26%, #18181b 50%, #09090a 74%, #151517 100%);
    }

    .bg-folds {
      position: absolute;
      inset: -12%;
      z-index: 1;
      opacity: 0.72;
      background:
        conic-gradient(from 165deg at 50% 18%, transparent 0deg, rgba(255,255,255,0.03) 22deg, transparent 48deg, rgba(255,255,255,0.025) 75deg, transparent 110deg),
        radial-gradient(circle at 18% 22%, rgba(255, 255, 255, 0.055) 0%, transparent 42%),
        radial-gradient(circle at 84% 26%, rgba(255, 255, 255, 0.045) 0%, transparent 40%),
        radial-gradient(ellipse 88% 32% at 14% 46%, rgba(255, 255, 255, 0.035) 0%, transparent 58%),
        radial-gradient(ellipse 85% 32% at 88% 48%, rgba(255, 255, 255, 0.04) 0%, transparent 58%);
      pointer-events: none;
    }

    .deco-svg {
      position: absolute;
      inset: 0;
      width: 764px;
      height: 1024px;
      z-index: 2;
      pointer-events: none;
    }

    .bg-grain {
      position: absolute;
      inset: 0;
      z-index: 3;
      opacity: 0.045;
      pointer-events: none;
    }

    .watermark-wrap {
      position: absolute;
      inset: 0;
      z-index: 4;
      pointer-events: none;
    }

    .top-left {
      position: absolute;
      top: 29px;
      left: 44px;
      z-index: 6;
      color: var(--cream);
      font-family: 'Montserrat', sans-serif;
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.32;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      opacity: 0.92;
    }

    .top-right {
      position: absolute;
      top: 32px;
      right: 44px;
      z-index: 6;
      color: var(--cream);
      font-family: 'Montserrat', sans-serif;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.92;
    }

    .name-badges {
      position: absolute;
      top: 158px;
      right: 56px;
      z-index: 8;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }

    .name-pill {
      background: linear-gradient(180deg, rgba(31, 31, 33, 0.96) 0%, rgba(15, 15, 17, 0.98) 100%);
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.07);
      border-radius: 8px;
      color: #e6d7bd;
      font-family: 'Grenze', Georgia, serif;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      line-height: 0.96;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
      display: inline-block;
      transform-origin: right center;
    }

    .name-pill.top {
      font-size: 36px;
      padding: 5px 16px 7px 20px;
      transform: scaleY(1.08);
    }

    .name-pill.bot {
      font-size: 35px;
      padding: 5px 18px 7px 22px;
      margin-right: 2px;
      transform: scaleY(1.08);
    }

    .portrait-aura {
      position: absolute;
      left: 170px;
      top: 50px;
      width: 430px;
      height: 580px;
      z-index: 9;
      background: radial-gradient(ellipse 55% 60% at 50% 45%, rgba(255, 240, 220, 0.075) 0%, transparent 72%);
      pointer-events: none;
    }

    .portrait-img {
      position: absolute;
      left: 172px;
      top: 45px;
      width: 420px;
      height: 615px;
      z-index: 10;
      object-fit: contain;
      object-position: bottom center;
      pointer-events: none;
      filter: drop-shadow(0 10px 24px rgba(0, 0, 0, 0.65));
    }

    .portrait-fallback {
      position: absolute;
      left: 252px;
      top: 170px;
      width: 260px;
      height: 260px;
      border-radius: 50%;
      z-index: 10;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 35% 30%, #2b2b2f 0%, #141416 100%);
      border: 2px solid rgba(223, 210, 190, 0.25);
      color: var(--cream);
      font-family: 'Grenze', Georgia, serif;
      font-size: 96px;
      font-weight: 900;
    }

    .lower-fade {
      position: absolute;
      left: 0;
      right: 0;
      top: 560px;
      height: 265px;
      z-index: 11;
      background: linear-gradient(180deg, rgba(13, 13, 15, 0) 0%, rgba(13, 13, 15, 0.65) 38%, rgba(13, 13, 15, 0.97) 78%, rgba(13, 13, 15, 1) 100%);
      pointer-events: none;
    }

    .floating-app-tile {
      position: absolute;
      left: 68px;
      top: 198px;
      width: 111px;
      height: 111px;
      z-index: 13;
      border-radius: 22px;
      background: linear-gradient(145deg, #272729 0%, #121214 55%, #0c0c0d 100%);
      border: 1.4px solid rgba(255, 255, 255, 0.16);
      box-shadow:
        0 20px 38px rgba(0, 0, 0, 0.85),
        inset 0 1px 1px rgba(255, 255, 255, 0.25),
        inset 0 -2px 6px rgba(0, 0, 0, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .floating-app-tile img {
      width: 74px;
      height: 74px;
      object-fit: contain;
      filter: drop-shadow(0 4px 12px rgba(0, 155, 255, 0.38));
    }

    .heart-left {
      position: absolute;
      left: -32px;
      top: 534px;
      width: 118px;
      height: 118px;
      z-index: 13;
      transform: rotate(-18deg);
      filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.85)) blur(0.65px);
      pointer-events: none;
    }

    .heart-right {
      position: absolute;
      right: -30px;
      top: 472px;
      width: 174px;
      height: 174px;
      z-index: 13;
      transform: rotate(18deg);
      filter: drop-shadow(0 22px 32px rgba(0, 0, 0, 0.9)) blur(0.7px);
      pointer-events: none;
    }

    .role-block {
      position: absolute;
      left: 0;
      right: 0;
      top: 658px;
      z-index: 15;
      text-align: center;
      pointer-events: none;
      padding: 0 24px;
    }

    .role-title {
      font-family: 'Grenze', Georgia, serif;
      font-weight: 900;
      font-size: 70px;
      line-height: 0.9;
      letter-spacing: 0.015em;
      text-transform: uppercase;
      background: linear-gradient(180deg, #fff5e3 0%, #ecd9bc 55%, #cbb595 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.95));
      display: inline-block;
      transform: scaleX(0.95);
    }

    .role-sub {
      margin-top: 2px;
      font-family: 'Grenze', Georgia, serif;
      font-weight: 900;
      font-size: 48px;
      line-height: 0.94;
      letter-spacing: 0.025em;
      text-transform: uppercase;
      background: linear-gradient(180deg, #fdf0da 0%, #e5d2b5 60%, #c8b191 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.95));
    }

    .role-org {
      margin-top: 4px;
      font-family: 'Montserrat', sans-serif;
      font-weight: 600;
      font-size: 20px;
      line-height: 1.2;
      letter-spacing: 0.015em;
      color: #dfd0ba;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
    }

    .action-bar-frame {
      position: absolute;
      left: 41px;
      right: 41px;
      top: 853px;
      height: 74px;
      z-index: 16;
      border-radius: 24px;
      border: 1.5px solid #bfa994;
      background: linear-gradient(180deg, rgba(16, 16, 18, 0.94) 0%, rgba(10, 10, 12, 0.97) 100%);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 18px;
    }

    .action-side {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--cream);
      text-decoration: none;
      max-width: 225px;
    }

    .action-side.right {
      text-align: right;
    }

    .action-meta small {
      display: block;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #d8c8b4;
      line-height: 1.25;
    }

    .action-meta strong {
      display: block;
      font-size: 16.5px;
      font-weight: 500;
      color: #f0e4d2;
      letter-spacing: -0.01em;
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tg-circle {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #ddd0be;
      display: grid;
      place-items: center;
      flex: none;
    }

    .center-bank-card {
      position: absolute;
      left: 50%;
      top: 805px;
      width: 168px;
      height: 142px;
      transform: translateX(-50%);
      z-index: 18;
      border-radius: 22px;
      border: 1.5px solid #aa9988;
      background: radial-gradient(circle at 50% 34%, #242427 0%, #141416 65%, #0c0c0e 100%);
      box-shadow:
        0 18px 38px rgba(0, 0, 0, 0.92),
        inset 0 1px 1px rgba(255, 255, 255, 0.16);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 10px 8px 12px;
      text-align: center;
    }

    .center-bank-card img {
      width: 46px;
      height: 46px;
      object-fit: contain;
      margin-bottom: 8px;
      filter: drop-shadow(0 3px 8px rgba(0, 145, 255, 0.4));
    }

    .center-bank-card .bank-title {
      font-family: 'Montserrat', sans-serif;
      font-size: 19px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #dfd0be;
      line-height: 1.15;
    }

    .center-bank-card .bank-sub {
      margin-top: 3px;
      font-family: 'Montserrat', sans-serif;
      font-size: 10.2px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #cfc0ad;
      text-transform: uppercase;
    }

    .footer-bar {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 56px;
      z-index: 20;
      background: linear-gradient(180deg, var(--footer-bg-top) 0%, var(--footer-bg-bot) 100%);
      box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.35);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 42px;
      color: var(--ink-dark);
    }

    .footer-label {
      font-family: 'Montserrat', sans-serif;
      font-size: 14.5px;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #211e1c;
    }

    .footer-logos {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .footer-badge-dark {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #0d1624;
      border: 1.5px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
      display: grid;
      place-items: center;
      overflow: hidden;
    }

    .footer-badge-dark img {
      width: 24px;
      height: 24px;
      object-fit: contain;
    }

    .footer-diu-crest {
      height: 34px;
      width: auto;
      object-fit: contain;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.25));
    }
  </style>
</head>
<body>
  <main class="poster" aria-label="DIUSync Contributor Poster">
    <div class="bg-drape"></div>
    <div class="bg-folds"></div>

    <svg class="deco-svg" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="halftoneDots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#d8c8b4" opacity="0.58" />
        </pattern>
        <pattern id="softDots" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.2" fill="#e5d7c4" opacity="0.4" />
        </pattern>
        <linearGradient id="creamArcGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e3d5c3" />
          <stop offset="50%" stop-color="#cfc0ad" />
          <stop offset="100%" stop-color="#bcae9b" />
        </linearGradient>
        <linearGradient id="halftoneFadeLeft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.72" />
          <stop offset="65%" stop-color="#fff" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="halftoneFadeRight" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.75" />
          <stop offset="65%" stop-color="#fff" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <mask id="maskLeftDots">
          <rect width="764" height="1024" fill="url(#halftoneFadeLeft)" />
        </mask>
        <mask id="maskRightDots">
          <rect width="764" height="1024" fill="url(#halftoneFadeRight)" />
        </mask>
        <radialGradient id="topCenterGlow" cx="50%" cy="0%" r="45%">
          <stop offset="0%" stop-color="#f2e6d4" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#f2e6d4" stop-opacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="382" cy="18" rx="220" ry="150" fill="url(#topCenterGlow)" />
      <circle cx="382" cy="-24" r="262" fill="none" stroke="rgba(225,213,195,0.06)" stroke-width="2" />
      <circle cx="382" cy="-24" r="326" fill="none" stroke="rgba(225,213,195,0.04)" stroke-width="1.5" />
      <circle cx="382" cy="-24" r="204" fill="none" stroke="url(#creamArcGrad)" stroke-width="19" opacity="0.88" />
      <circle cx="382" cy="-24" r="204" fill="none" stroke="url(#softDots)" stroke-width="19" opacity="0.55" />

      <path d="M -30 785 Q 160 835 280 995" fill="none" stroke="url(#halftoneDots)" stroke-width="64" mask="url(#maskLeftDots)" />
      <path d="M 794 768 Q 610 826 485 995" fill="none" stroke="url(#halftoneDots)" stroke-width="66" mask="url(#maskRightDots)" />

      <path d="M -25 816 Q 134 854 246 984" fill="none" stroke="url(#creamArcGrad)" stroke-width="20" stroke-linecap="round" opacity="0.92" />
      <path d="M 789 796 Q 630 844 516 984" fill="none" stroke="url(#creamArcGrad)" stroke-width="20" stroke-linecap="round" opacity="0.92" />
    </svg>

    <svg class="bg-grain" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <filter id="filmNoise">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
      </filter>
      <rect width="764" height="1024" filter="url(#filmNoise)" />
    </svg>

    <svg class="watermark-wrap" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="syncGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e0d3bf" stop-opacity="0.82" />
          <stop offset="55%" stop-color="#cfc2ac" stop-opacity="0.64" />
          <stop offset="88%" stop-color="#9e927f" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#0d0d0e" stop-opacity="0.02" />
        </linearGradient>
        <pattern id="syncDots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#181715" opacity="0.28" />
        </pattern>
      </defs>
      <g transform="translate(382, 610) scale(1.03, 1.92)">
        <text x="0" y="0" text-anchor="middle" font-family="'Bebas Neue', Impact, sans-serif" font-size="310" font-weight="700" letter-spacing="14" fill="url(#syncGrad)">${escapeHtml(config.watermarkText || "SYNC")}</text>
        <text x="0" y="0" text-anchor="middle" font-family="'Bebas Neue', Impact, sans-serif" font-size="310" font-weight="700" letter-spacing="14" fill="url(#syncDots)" opacity="0.3">${escapeHtml(config.watermarkText || "SYNC")}</text>
      </g>
    </svg>

    <div class="top-left">
      ${escapeHtml(config.topLeftLine1)}<br />
      ${escapeHtml(config.topLeftLine2)}
    </div>
    <div class="top-right">${escapeHtml(config.topRight)}</div>

    <div class="name-badges">
      ${topPillHtml}
      ${botPillHtml}
    </div>

    <div class="portrait-aura"></div>
    ${portraitBlock}
    <div class="lower-fade"></div>

    <div class="floating-app-tile">
      <img src="${assets.diusyncLogoUri}" alt="DIUSync Icon" />
    </div>

    <svg class="heart-left" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="puckL" cx="38%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#606066" />
          <stop offset="38%" stop-color="#222225" />
          <stop offset="82%" stop-color="#0b0b0d" />
          <stop offset="100%" stop-color="#45454a" />
        </radialGradient>
        <linearGradient id="rimL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.6" />
          <stop offset="50%" stop-color="#55555a" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#d4d4d8" stop-opacity="0.45" />
        </linearGradient>
        <linearGradient id="heartFillL" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#bcbcc2" />
          <stop offset="55%" stop-color="#87878d" />
          <stop offset="100%" stop-color="#5a5a60" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="104" height="104" rx="44" fill="url(#puckL)" stroke="url(#rimL)" stroke-width="2.5" />
      <path d="M60 88 C60 88 28 69 28 48 C28 36 37 28 48 28 C54 28 58 31 60 35 C62 31 66 28 72 28 C83 28 92 36 92 48 C92 69 60 88 60 88 Z" fill="url(#heartFillL)" />
    </svg>

    <svg class="heart-right" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="puckR" cx="35%" cy="26%" r="72%">
          <stop offset="0%" stop-color="#76767d" />
          <stop offset="34%" stop-color="#252529" />
          <stop offset="78%" stop-color="#0a0a0b" />
          <stop offset="100%" stop-color="#56565d" />
        </radialGradient>
        <linearGradient id="rimR" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
          <stop offset="45%" stop-color="#525258" stop-opacity="0.2" />
          <stop offset="100%" stop-color="#e4e4e7" stop-opacity="0.58" />
        </linearGradient>
        <radialGradient id="heartGlowR" cx="42%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="55%" stop-color="#ececef" />
          <stop offset="100%" stop-color="#b4b4ba" />
        </radialGradient>
      </defs>
      <rect x="10" y="10" width="140" height="140" rx="58" fill="url(#puckR)" stroke="url(#rimR)" stroke-width="3" />
      <path d="M80 116 C80 116 38 91 38 64 C38 48 50 37 64 37 C72 37 77 41 80 46 C83 41 88 37 96 37 C110 37 122 48 122 64 C122 91 80 116 80 116 Z" fill="url(#heartGlowR)" />
    </svg>

    <section class="role-block">
      <h1 class="role-title">${escapeHtml(config.roleTop)}</h1>
      <h2 class="role-sub">${escapeHtml(config.roleBot)}</h2>
      <p class="role-org">${escapeHtml(config.orgLabel)}</p>
    </section>

    <div class="action-bar-frame">
      <a class="action-side" href="${escapeHtml(config.websiteHref)}" target="_blank" rel="noopener">
        <svg width="38" height="38" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="19" cy="19" r="15.5" stroke="#ddd0be" stroke-width="2" />
          <ellipse cx="19" cy="19" rx="7.5" ry="15.5" stroke="#ddd0be" stroke-width="1.8" />
          <line x1="19" y1="3.5" x2="19" y2="34.5" stroke="#ddd0be" stroke-width="1.8" />
          <line x1="3.5" y1="19" x2="34.5" y2="19" stroke="#ddd0be" stroke-width="1.8" />
          <path d="M6 12 H32" stroke="#ddd0be" stroke-width="1.6" />
          <path d="M6 26 H32" stroke="#ddd0be" stroke-width="1.6" />
        </svg>
        <div class="action-meta">
          <small>${escapeHtml(config.websiteLabel)}</small>
          <strong>${escapeHtml(config.websiteValue)}</strong>
        </div>
      </a>

      <a class="action-side right" href="${escapeHtml(config.ctaHref)}" target="_blank" rel="noopener">
        <div class="action-meta">
          <small>${escapeHtml(config.ctaLabel)}</small>
          <strong>${escapeHtml(config.ctaValue)}</strong>
        </div>
        <div class="tg-circle">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#141416" xmlns="http://www.w3.org/2000/svg">
            <path d="M21.8 4.2L2.6 11.6c-1.3.5-1.3 1.3-.2 1.6l4.9 1.5 11.4-7.2c.5-.3 1-.1.6.2L10 16l-.4 5.1c.6 0 .9-.3 1.2-.6l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.2-15.1c.3-1.3-.5-1.9-1.3-1.7z" />
          </svg>
        </div>
      </a>
    </div>

    <div class="center-bank-card">
      <img src="${assets.diusyncLogoUri}" alt="DIUSync Emblem" />
      <div class="bank-title">${escapeHtml(config.centerTitle)}</div>
      <div class="bank-sub">${escapeHtml(config.centerSub)}</div>
    </div>

    <footer class="footer-bar">
      <span class="footer-label">${escapeHtml(config.footerLeft)}</span>
      <div class="footer-logos">
        <div class="footer-badge-dark">
          <img src="${assets.diusyncLogoUri}" alt="DIUSync" />
        </div>
        <img class="footer-diu-crest" src="${assets.diuCrestUri}" alt="Daffodil International University" />
      </div>
      <span class="footer-label">${escapeHtml(config.footerRight)}</span>
    </footer>
  </main>

  <script>
    (function fitPoster() {
      var poster = document.querySelector('.poster');
      function resize() {
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var pad = vw > 800 ? 24 : 0;
        var scale = Math.min(1, (vw - pad) / 764, (vh - pad) / 1024);
        if (scale < 1) {
          poster.style.transform = 'scale(' + scale + ')';
          poster.style.marginBottom = '-' + (1024 * (1 - scale)) + 'px';
        } else {
          poster.style.transform = '';
          poster.style.marginBottom = '';
        }
      }
      window.addEventListener('resize', resize);
      resize();
    })();
  </script>
</body>
</html>`;
}
