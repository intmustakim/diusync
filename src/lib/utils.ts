import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalizes image and media URLs so that images uploaded in development (localhost)
 * or via third-party storage (ImgBB) correctly display and are masked across all environments,
 * formatting them cleanly as `/image/{id}.{ext}` (e.g. `/image/b5gsGs1Q.jpg`).
 */
export function normalizeMediaUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  let trimmed = url.trim();
  if (!trimmed) return "";

  // 1. If it's already a clean root-relative vanity URL: /image/{id}.{ext}
  if (/^\/image\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?$/i.test(trimmed)) {
    return trimmed;
  }

  // 2. If it has a host before /image/{file} (e.g. https://diusync.com/image/... or http://localhost:3000/image/...)
  if (trimmed.includes("/image/")) {
    const idx = trimmed.indexOf("/image/");
    const candidate = trimmed.substring(idx);
    if (/^\/image\/[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9]+)?$/i.test(candidate)) {
      return candidate;
    }
  }

  // 3. Unpack legacy masked URLs: /api/image?url=...
  if (trimmed.includes("/api/image?url=")) {
    try {
      const raw = decodeURIComponent(trimmed.split("/api/image?url=")[1].split("&")[0]);
      if (raw && raw !== trimmed) {
        trimmed = raw;
      }
    } catch {}
  }

  // 4. Handle ImgBB URLs: https://i.ibb.co/{id}/{filename} or https://ibb.co/{id}
  const ibbMatch = trimmed.match(
    /^https?:\/\/(?:i\.)?ibb\.co(?:\.com)?\/([a-zA-Z0-9_-]+)(?:\/([^/?#]+))?/i
  );
  if (ibbMatch) {
    const id = ibbMatch[1];
    const filename = ibbMatch[2] || "";
    const extMatch = filename.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
    return `/image/${id}.${ext}`;
  }

  // 5. Handle Community Image IDs: /api/community-image?id=...
  if (trimmed.includes("/api/community-image?id=")) {
    const id = trimmed.split("/api/community-image?id=")[1].split("&")[0].replace(/[^a-zA-Z0-9_-]/g, "");
    if (id) {
      return `/image/${id}.jpg`;
    }
  }

  // 6. Strip localhost / 127.0.0.1 origins
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    const relative = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, "");
    return normalizeMediaUrl(relative);
  }

  return trimmed;
}

/**
 * Resolves a WhatsApp phone number, @username, wa.me path, or full URL
 * into a valid https://wa.me/... or external URL.
 */
export function buildWhatsAppUrl(
  raw?: string | null,
  fallback = "https://wa.me/"
): string {
  const cleaned = (raw || "").replace(/^h+ttp/i, "http").trim();
  if (!cleaned) return fallback;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (/wa\.me\//i.test(cleaned)) {
    return `https://${cleaned.slice(cleaned.toLowerCase().indexOf("wa.me/"))}`;
  }
  const stripped = cleaned.replace(/^@/, "");
  if (/^\+?[\d\s\-()]{6,}$/.test(stripped)) {
    const digits = stripped.replace(/[^0-9]/g, "");
    return digits ? `https://wa.me/${digits}` : fallback;
  }
  return `https://wa.me/${stripped}`;
}
