/**
 * Security utilities for DIUSync API routes:
 * - Domain / URL whitelist verification (SSRF prevention)
 * - Safe alphanumeric ID sanitization
 * - Common security response headers
 */

// Trusted external hostnames allowed for proxying files/PDFs
const ALLOWED_PROXY_DOMAINS = [
  "files.ourdiu.com",
  "webbackend.daffodilvarsity.edu.bd",
  "daffodilvarsity.edu.bd",
  "notice.daffodilvarsity.edu.bd",
  "diu.edu.bd",
  "pub-a390704ccc314f3eb82b5d00f14d9685.r2.dev",
  "bba-archive.com",
];

/**
 * Validates whether a given URL is safe to fetch upstream.
 * Prevents SSRF attacks against internal network, cloud metadata (169.254.169.254),
 * and unauthorized third-party services.
 */
export function isAllowedProxyUrl(urlString: string): boolean {
  if (!urlString || typeof urlString !== "string") return false;

  try {
    const parsed = new URL(urlString);
    // Must be https only
    if (parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    // Disallow loopback, private networks and cloud metadata
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("172.16.") ||
      hostname === "169.254.169.254"
    ) {
      return false;
    }

    return ALLOWED_PROXY_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

/**
 * Sanitizes an ID string ensuring it only contains safe alphanumeric characters and hyphens.
 * Rejects path traversal and dangerous characters.
 */
export function sanitizeId(rawId: string | null | undefined, maxLen = 64): string {
  if (!rawId || typeof rawId !== "string") return "";
  const cleaned = rawId.replace(/\.pdf$/i, "").trim().toLowerCase();
  const safe = cleaned.replace(/[^a-z0-9-]/g, "");
  return safe.slice(0, maxLen);
}

/**
 * Security headers for proxy responses
 */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
