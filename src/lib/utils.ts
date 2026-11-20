import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalizes image and media URLs so that images uploaded in development (localhost)
 * or via fallback storage correctly display across all environments, including
 * production Vercel preview domains, custom domains, and mobile devices.
 */
export function normalizeMediaUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  // If the URL references our community-image endpoint, always use root-relative path
  // so it loads seamlessly from whatever origin (localhost, vercel.app, diusync.com) the user is on.
  if (trimmed.includes("/api/community-image?id=")) {
    const idx = trimmed.indexOf("/api/community-image?id=");
    return trimmed.substring(idx);
  }

  // If it's a localhost/127.0.0.1 absolute URL pointing to static files or API:
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, "");
  }

  return trimmed;
}
