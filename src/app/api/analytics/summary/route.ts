import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";

const RTDB_BASE_URL = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  "https://diusyncs-default-rtdb.firebaseio.com"
).replace(/\/+$/, "");

const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60 * 1000;

function getDhakaDayKey(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to UTC ISO date
  }
  return new Date().toISOString().slice(0, 10);
}

async function fetchRtdbJson<T>(path: string, timeoutMs = 5000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${RTDB_BASE_URL}/${path}.json`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T | null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`analytics_summary_${ip}`, {
    limit: RATE_LIMIT,
    windowMs: RATE_WINDOW_MS,
  });
  const rlHeaders = rateLimitHeaders(RATE_LIMIT, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: rlHeaders }
    );
  }

  const { searchParams } = new URL(request.url);
  const requestedDay = searchParams.get("day") || "";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(requestedDay)
    ? requestedDay
    : getDhakaDayKey();

  const [totals, todayData, online] = await Promise.all([
    fetchRtdbJson<{ views?: number; visitors?: number }>("analytics/totals"),
    fetchRtdbJson<{ views?: number; visitors?: number }>(`analytics/daily/${today}`),
    fetchRtdbJson<Record<string, unknown>>("analytics/online"),
  ]);

  const cutoff = Date.now() - 120_000;
  const onlineNow = Object.values(online ?? {}).filter(
    (stamp) => typeof stamp !== "number" || stamp > cutoff
  ).length;

  return NextResponse.json(
    {
      totalViews: totals?.views ?? 0,
      totalVisitors: totals?.visitors ?? 0,
      todayViews: todayData?.views ?? 0,
      todayVisitors: todayData?.visitors ?? 0,
      onlineNow,
      fetchedAt: Date.now(),
    },
    {
      status: 200,
      headers: {
        ...rlHeaders,
        "Cache-Control": "public, s-maxage=45, stale-while-revalidate=90",
      },
    }
  );
}
