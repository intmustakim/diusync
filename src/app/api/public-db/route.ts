import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";

const RTDB_BASE_URL = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  "https://diusyncs-default-rtdb.firebaseio.com"
).replace(/\/+$/, "");

const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60 * 1000;

/**
 * Only public, semi-static RTDB paths may be served via the Edge-cached proxy.
 * Private, user-specific, or admin-only nodes are strictly excluded.
 */
const ALLOWED_PREFIXES = [
  "siteConfig",
  "departments",
  "routines/active",
  "routines/activeExam",
  "routines/versions",
  "teachers",
  "courses",
  "contributors",
  "documents",
  "menuSections",
  "broadcasts",
  "crSettings",
] as const;

function isAllowedPublicPath(rawPath: string): string | null {
  const clean = rawPath.replace(/^\/+|\/+$/g, "");
  if (
    !clean ||
    clean.length > 240 ||
    clean.includes("..") ||
    clean.includes("?") ||
    clean.includes("#") ||
    clean.includes("\\") ||
    /[\x00-\x1f\x7f]/.test(clean)
  ) {
    return null;
  }

  const allowed = ALLOWED_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
  return allowed ? clean : null;
}

function sanitizePublicPayload(path: string, data: unknown): unknown {
  if (
    (path === "siteConfig" || path.startsWith("siteConfig/")) &&
    data &&
    typeof data === "object" &&
    !Array.isArray(data)
  ) {
    const clone = { ...(data as Record<string, unknown>) };
    delete clone.imgbbApiKey;
    return clone;
  }
  return data;
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`public_db_${ip}`, {
    limit: RATE_LIMIT,
    windowMs: RATE_WINDOW_MS,
  });
  const rlHeaders = rateLimitHeaders(RATE_LIMIT, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: rlHeaders }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawPath = searchParams.get("path") || "";
  const cleanPath = isAllowedPublicPath(rawPath);

  if (!cleanPath) {
    return NextResponse.json(
      { error: "Invalid or disallowed database path." },
      { status: 403, headers: rlHeaders }
    );
  }

  const encodedPath = cleanPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${RTDB_BASE_URL}/${encodedPath}.json`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to fetch public database resource." },
        { status: 502, headers: rlHeaders }
      );
    }
    const rawData = await res.json();
    const data = sanitizePublicPayload(cleanPath, rawData ?? null);

    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: {
          ...rlHeaders,
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Upstream database request timed out." },
      { status: 504, headers: rlHeaders }
    );
  } finally {
    clearTimeout(timer);
  }
}
