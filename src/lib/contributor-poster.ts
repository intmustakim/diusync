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
    : "CONTRIBUTOR";

  return {
    ...DEFAULT_POSTER_CONFIG,
    topLeftLine1,
    topLeftLine2: "DIUSYNC TEAM",
    nameTop,
    nameBot,
    roleTop,
    roleBot,
    orgLabel: "DIUSync",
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
  const candidates =
    url.startsWith("data:") || url.startsWith("blob:")
      ? [url]
      : resolveContributorPhotoCandidates(url);

  let lastError: unknown = null;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { cache: "no-store" });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("svg") && candidate.startsWith("/image/")) {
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
 * 2) Applies a soft linear alpha fade at the bottom 12% edge so chest/waist
 *    portraits blend seamlessly behind "FOUNDER & LEAD" without hard crop seams.
 */
export async function applyPortraitWaistFade(
  blob: Blob,
  bottomFadeRatio = 0.12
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

    const padX = Math.round((maxX - minX + 1) * 0.03);
    const padTop = Math.round((maxY - minY + 1) * 0.02);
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
 * Generates the exact 1:1 standalone 764x1024 HTML file matching the
 * target DIUSync poster (Germania One display typography, Six Caps watermark,
 * dark satin curtain folds, radial halftone corners & sweeping arcs,
 * 3D metallic hearts, glossy DIUSync badge, and cream academic footer).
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
  <link href="https://fonts.googleapis.com/css2?family=Germania+One&family=Montserrat:wght@400;500;600;700;800&family=Six+Caps&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --cream: #dfd2be;
      --cream-bright: #f2e5cf;
      --footer-bg-top: #ccb8a4;
      --footer-bg-bot: #c1ac95;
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
      background: #09090a;
      box-shadow: 0 30px 90px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06);
      flex: none;
      user-select: none;
    }

    .bg-drape {
      position: absolute;
      inset: 0;
      z-index: 1;
      background:
        radial-gradient(ellipse 68% 54% at 50% 42%, rgba(46, 45, 48, 0.42) 0%, rgba(11, 11, 13, 0.94) 72%, #060607 100%),
        linear-gradient(132deg, #17171a 0%, #09090a 28%, #161619 52%, #080809 76%, #131316 100%);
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
      top: 28px;
      left: 44px;
      z-index: 6;
      color: var(--cream);
      font-family: 'Montserrat', sans-serif;
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.32;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      opacity: 0.9;
    }

    .top-right {
      position: absolute;
      top: 32px;
      right: 44px;
      z-index: 6;
      color: var(--cream);
      font-family: 'Montserrat', sans-serif;
      font-size: 15px;
      font-weight: 500;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.9;
    }

    .name-badges {
      position: absolute;
      top: 156px;
      right: 54px;
      z-index: 8;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }

    .name-pill {
      background: linear-gradient(180deg, rgba(24, 24, 26, 0.95) 0%, rgba(14, 14, 16, 0.97) 100%);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      border-radius: 7px;
      color: #dfd0ba;
      font-family: 'Germania One', Georgia, serif;
      font-weight: 400;
      text-transform: uppercase;
      letter-spacing: 0.025em;
      line-height: 0.95;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
      display: inline-block;
    }

    .name-pill.top {
      font-size: 38px;
      padding: 5px 18px 6px 20px;
    }

    .name-pill.bot {
      font-size: 37px;
      padding: 5px 18px 6px 22px;
      margin-right: 2px;
    }

    .portrait-aura {
      position: absolute;
      left: 165px;
      top: 44px;
      width: 435px;
      height: 600px;
      z-index: 9;
      background: radial-gradient(ellipse 55% 60% at 50% 45%, rgba(255, 240, 220, 0.07) 0%, transparent 72%);
      pointer-events: none;
    }

    .portrait-img {
      position: absolute;
      left: 142px;
      top: 38px;
      width: 480px;
      height: 660px;
      z-index: 10;
      object-fit: contain;
      object-position: bottom center;
      pointer-events: none;
      filter: drop-shadow(0 12px 28px rgba(0, 0, 0, 0.68));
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
      font-family: 'Germania One', Georgia, serif;
      font-size: 96px;
    }

    .lower-fade {
      position: absolute;
      left: 0;
      right: 0;
      top: 615px;
      height: 215px;
      z-index: 11;
      background: linear-gradient(180deg, rgba(9, 9, 10, 0) 0%, rgba(9, 9, 10, 0.52) 32%, rgba(9, 9, 10, 0.94) 68%, rgba(9, 9, 10, 1) 100%);
      pointer-events: none;
    }

    .floating-app-tile {
      position: absolute;
      left: 68px;
      top: 196px;
      width: 112px;
      height: 112px;
      z-index: 13;
      border-radius: 22px;
      background: linear-gradient(145deg, #252528 0%, #111113 58%, #0a0a0c 100%);
      border: 1.4px solid rgba(255, 255, 255, 0.16);
      box-shadow:
        0 20px 42px rgba(0, 0, 0, 0.88),
        inset 0 1px 1px rgba(255, 255, 255, 0.24),
        inset 0 -2px 6px rgba(0, 0, 0, 0.65);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .floating-app-tile img {
      width: 74px;
      height: 74px;
      object-fit: contain;
      filter: drop-shadow(0 4px 12px rgba(0, 155, 255, 0.4));
    }

    .heart-left {
      position: absolute;
      left: -34px;
      top: 526px;
      width: 126px;
      height: 126px;
      z-index: 13;
      transform: rotate(-18deg);
      filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.85)) blur(0.6px);
      pointer-events: none;
    }

    .heart-right {
      position: absolute;
      right: -28px;
      top: 472px;
      width: 174px;
      height: 174px;
      z-index: 13;
      transform: rotate(15deg);
      filter: drop-shadow(0 22px 32px rgba(0, 0, 0, 0.9)) blur(0.6px);
      pointer-events: none;
    }

    .role-block {
      position: absolute;
      left: 0;
      right: 0;
      top: 660px;
      z-index: 15;
      text-align: center;
      pointer-events: none;
      padding: 0 24px;
    }

    .role-title {
      font-family: 'Germania One', Georgia, serif;
      font-weight: 400;
      font-size: 70px;
      line-height: 0.92;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      background: linear-gradient(180deg, #fff5e2 0%, #ebdcc1 58%, #ccb99c 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 5px 12px rgba(0, 0, 0, 0.95));
      display: inline-block;
    }

    .role-sub {
      margin-top: 2px;
      font-family: 'Germania One', Georgia, serif;
      font-weight: 400;
      font-size: 48px;
      line-height: 0.95;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      background: linear-gradient(180deg, #fcf0da 0%, #e4d3b6 60%, #c6b194 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 5px 12px rgba(0, 0, 0, 0.95));
    }

    .role-org {
      margin-top: 4px;
      font-family: 'Montserrat', sans-serif;
      font-weight: 600;
      font-size: 21px;
      line-height: 1.2;
      letter-spacing: 0.01em;
      color: #dfd0ba;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.85);
    }

    .action-bar-frame {
      position: absolute;
      left: 41px;
      right: 41px;
      top: 854px;
      height: 74px;
      z-index: 16;
      border-radius: 24px;
      border: 1.4px solid #b5a592;
      background: linear-gradient(180deg, #101012 0%, #0b0b0c 100%);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.05);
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
      top: 806px;
      width: 170px;
      height: 142px;
      transform: translateX(-50%);
      z-index: 18;
      border-radius: 24px;
      border: 1.4px solid #9e8f7e;
      background: radial-gradient(circle at 50% 34%, #222225 0%, #121214 65%, #0b0b0d 100%);
      box-shadow:
        0 18px 38px rgba(0, 0, 0, 0.94),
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
      height: 55px;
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
      gap: 24px;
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

    <!-- Silk Curtain Folds + Radial Halftone Corner Textures + Cream Sweeping Arcs -->
    <svg class="deco-svg" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="silkBlur">
          <feGaussianBlur stdDeviation="24" />
        </filter>
        <pattern id="halftoneGrid" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.45" fill="#d9cbb7" opacity="0.62" />
        </pattern>
        <pattern id="softDots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#e5d7c4" opacity="0.45" />
        </pattern>
        <linearGradient id="creamArcGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e3d5c3" />
          <stop offset="50%" stop-color="#cfc0ad" />
          <stop offset="100%" stop-color="#bcae9b" />
        </linearGradient>
        <radialGradient id="topCenterGlow" cx="50%" cy="0%" r="48%">
          <stop offset="0%" stop-color="#f2e6d4" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#f2e6d4" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="cornerDotsBL" cx="6%" cy="92%" r="24%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.92" />
          <stop offset="55%" stop-color="#fff" stop-opacity="0.4" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="cornerDotsBR" cx="94%" cy="92%" r="24%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.92" />
          <stop offset="55%" stop-color="#fff" stop-opacity="0.4" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="flankDotsL" cx="0%" cy="55%" r="30%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.65" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="flankDotsR" cx="100%" cy="48%" r="30%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.65" />
          <stop offset="100%" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <mask id="maskCornerBL"><rect width="764" height="1024" fill="url(#cornerDotsBL)" /></mask>
        <mask id="maskCornerBR"><rect width="764" height="1024" fill="url(#cornerDotsBR)" /></mask>
        <mask id="maskFlankL"><rect width="764" height="1024" fill="url(#flankDotsL)" /></mask>
        <mask id="maskFlankR"><rect width="764" height="1024" fill="url(#flankDotsR)" /></mask>
      </defs>

      <!-- Diagonal dark silk curtain folds -->
      <g filter="url(#silkBlur)" opacity="0.55">
        <path d="M -40 160 Q 170 240 310 520 L 180 560 Q 60 320 -60 260 Z" fill="#232225" />
        <path d="M 810 120 Q 600 220 460 510 L 620 560 Q 720 340 830 260 Z" fill="#262528" />
        <path d="M -30 420 Q 120 450 220 710 L 70 760 Q -20 580 -50 510 Z" fill="#1e1d20" />
        <path d="M 800 390 Q 650 430 550 710 L 700 760 Q 790 570 830 490 Z" fill="#222124" />
      </g>

      <!-- Radial Halftone Texture Sweeps on Left, Right, and Lower Corners -->
      <rect width="764" height="1024" fill="url(#halftoneGrid)" mask="url(#maskFlankL)" opacity="0.28" />
      <rect width="764" height="1024" fill="url(#halftoneGrid)" mask="url(#maskFlankR)" opacity="0.28" />
      <rect width="764" height="1024" fill="url(#halftoneGrid)" mask="url(#maskCornerBL)" opacity="0.48" />
      <rect width="764" height="1024" fill="url(#halftoneGrid)" mask="url(#maskCornerBR)" opacity="0.48" />

      <!-- Soft top center ambient glow & faint concentric rings -->
      <ellipse cx="382" cy="18" rx="220" ry="150" fill="url(#topCenterGlow)" />
      <circle cx="382" cy="-26" r="256" fill="none" stroke="rgba(225,213,195,0.06)" stroke-width="2" />
      <circle cx="382" cy="-26" r="322" fill="none" stroke="rgba(225,213,195,0.04)" stroke-width="1.5" />

      <!-- Top center cream arc with halftone dot overlay -->
      <circle cx="382" cy="-26" r="196" fill="none" stroke="url(#creamArcGrad)" stroke-width="19" opacity="0.9" />
      <circle cx="382" cy="-26" r="196" fill="none" stroke="url(#softDots)" stroke-width="19" opacity="0.58" />

      <!-- Lower curved arcs that sweep cleanly behind left & right edges of bottom pill card -->
      <path d="M -20 792 Q 96 826 202 976" fill="none" stroke="url(#creamArcGrad)" stroke-width="19" stroke-linecap="round" opacity="0.92" />
      <path d="M -20 792 Q 96 826 202 976" fill="none" stroke="url(#softDots)" stroke-width="19" opacity="0.45" />

      <path d="M 784 762 Q 668 812 558 976" fill="none" stroke="url(#creamArcGrad)" stroke-width="19" stroke-linecap="round" opacity="0.92" />
      <path d="M 784 762 Q 668 812 558 976" fill="none" stroke="url(#softDots)" stroke-width="19" opacity="0.45" />
    </svg>

    <svg class="bg-grain" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <filter id="filmNoise">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
      </filter>
      <rect width="764" height="1024" filter="url(#filmNoise)" />
    </svg>

    <!-- Tall Skinny Six Caps Background Watermark -->
    <svg class="watermark-wrap" viewBox="0 0 764 1024" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="syncGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dfd2bd" stop-opacity="0.88" />
          <stop offset="56%" stop-color="#cdc0aa" stop-opacity="0.68" />
          <stop offset="88%" stop-color="#9e927f" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#09090a" stop-opacity="0.02" />
        </linearGradient>
        <pattern id="syncDots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#181715" opacity="0.34" />
        </pattern>
      </defs>
      <g transform="translate(382, 642) scale(1.22, 1.24)">
        <text x="0" y="0" text-anchor="middle" font-family="'Six Caps', Impact, sans-serif" font-size="420" font-weight="400" letter-spacing="10" fill="url(#syncGrad)">${escapeHtml(config.watermarkText || "SYNC")}</text>
        <text x="0" y="0" text-anchor="middle" font-family="'Six Caps', Impact, sans-serif" font-size="420" font-weight="400" letter-spacing="10" fill="url(#syncDots)" opacity="0.32">${escapeHtml(config.watermarkText || "SYNC")}</text>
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

    <!-- Left 3D Tilted Metallic Chrome Heart -->
    <svg class="heart-left" viewBox="0 0 130 130" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="puckL" cx="40%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#5c5c62" />
          <stop offset="35%" stop-color="#1e1e22" />
          <stop offset="78%" stop-color="#0a0a0c" />
          <stop offset="100%" stop-color="#48484e" />
        </radialGradient>
        <linearGradient id="rimL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62" />
          <stop offset="45%" stop-color="#4a4a50" stop-opacity="0.2" />
          <stop offset="100%" stop-color="#d4d4d8" stop-opacity="0.45" />
        </linearGradient>
        <linearGradient id="heartFillL" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#ababb0" />
          <stop offset="60%" stop-color="#78787e" />
          <stop offset="100%" stop-color="#55555a" />
        </linearGradient>
      </defs>
      <ellipse cx="62" cy="68" rx="54" ry="50" fill="rgba(0,0,0,0.65)" />
      <rect x="10" y="10" width="106" height="106" rx="44" fill="url(#puckL)" stroke="url(#rimL)" stroke-width="3" />
      <path d="M63 92 C63 92 31 73 31 52 C31 40 40 31 51 31 C57 31 61 34 63 38 C65 34 69 31 75 31 C86 31 95 40 95 52 C95 73 63 92 63 92 Z" fill="url(#heartFillL)" />
    </svg>

    <!-- Right 3D Tilted Metallic Chrome Heart -->
    <svg class="heart-right" viewBox="0 0 170 170" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="puckR" cx="38%" cy="24%" r="72%">
          <stop offset="0%" stop-color="#72727a" />
          <stop offset="32%" stop-color="#222226" />
          <stop offset="76%" stop-color="#0a0a0c" />
          <stop offset="100%" stop-color="#58585f" />
        </radialGradient>
        <linearGradient id="rimR" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.78" />
          <stop offset="45%" stop-color="#4e4e54" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#e4e4e7" stop-opacity="0.6" />
        </linearGradient>
        <radialGradient id="heartGlowR" cx="42%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="60%" stop-color="#ececef" />
          <stop offset="100%" stop-color="#bdbdc4" />
        </radialGradient>
      </defs>
      <rect x="12" y="12" width="144" height="144" rx="58" fill="url(#puckR)" stroke="url(#rimR)" stroke-width="3.2" />
      <path d="M84 121 C84 121 40 95 40 67 C40 51 52 40 67 40 C75 40 81 44 84 49 C87 44 93 40 101 40 C116 40 128 51 128 67 C128 95 84 121 84 121 Z" fill="url(#heartGlowR)" />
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
