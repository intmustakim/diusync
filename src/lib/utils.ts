import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalizes image and media URLs so that images uploaded in development (localhost)
 * or via third-party storage (ImgBB) correctly display and are masked across all environments,
 * including production Vercel preview domains, custom domains, and mobile devices.
 */
export function normalizeMediaUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  // If already masked or community image relative path, return directly
  if (trimmed.startsWith("/api/image") || trimmed.startsWith("/api/community-image")) {
    return trimmed;
  }

  // If the URL references our community-image endpoint, always use root-relative path
  // so it loads seamlessly from whatever origin (localhost, vercel.app, diusync.com) the user is on.
  if (trimmed.includes("/api/community-image?id=")) {
    const idx = trimmed.indexOf("/api/community-image?id=");
    return trimmed.substring(idx);
  }

  // If it references our masked image proxy with a host, strip the host to keep it root-relative
  if (trimmed.includes("/api/image?url=")) {
    const idx = trimmed.indexOf("/api/image?url=");
    return trimmed.substring(idx);
  }

  // Mask ImgBB URLs through our internal application proxy to prevent external tracking/adblocker blocks
  if (/^https?:\/\/(i\.)?ibb\.co(\.com)?\//i.test(trimmed)) {
    const cleanUrl = trimmed.replace("i.ibb.co.com", "i.ibb.co").replace("ibb.co.com", "ibb.co");
    return `/api/image?url=${encodeURIComponent(cleanUrl)}`;
  }

  // If it's a localhost/127.0.0.1 absolute URL pointing to static files or API:
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, "");
  }

  return trimmed;
}
