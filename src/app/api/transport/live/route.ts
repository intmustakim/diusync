import { NextResponse } from "next/server";
import { rtdbGet, rtdbPut, rtdbDelete } from "@/lib/server-admin";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";
import {
  estimateEtaMinutes,
  haversineKm,
  resolveDestinationCoords,
} from "@/lib/transport-geo";

export const dynamic = "force-dynamic";

const RTDB_BASE_URL = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  "https://diusyncs-default-rtdb.firebaseio.com"
).replace(/\/+$/, "");

const STALE_LOCK_MS = 120_000; // 2 minutes without heartbeat -> auto-unlock
const SLOT_KEY_RE = /^[A-Za-z0-9_-]{3,80}$/;

export interface LiveBusRecord {
  slotKey: string;
  routeKey: string;
  routeName: string;
  direction: "from_home" | "from_campus";
  busNumber: string;
  lat: number;
  lng: number;
  speedKmh?: number | null;
  heading?: number | null;
  accuracy?: number | null;
  sessionId: string;
  source: "android" | "web";
  startedAt: number;
  updatedAt: number;
}

async function readAllLiveBuses(): Promise<Record<string, LiveBusRecord>> {
  try {
    const data = (await rtdbGet("transportLive")) as Record<string, LiveBusRecord> | null;
    return data || {};
  } catch {
    try {
      const res = await fetch(`${RTDB_BASE_URL}/transportLive.json`, {
        cache: "no-store",
      });
      if (!res.ok) return {};
      return ((await res.json()) as Record<string, LiveBusRecord>) || {};
    } catch {
      return {};
    }
  }
}

async function readOneLiveBus(slotKey: string): Promise<LiveBusRecord | null> {
  try {
    const data = (await rtdbGet(`transportLive/${slotKey}`)) as LiveBusRecord | null;
    return data || null;
  } catch {
    try {
      const res = await fetch(`${RTDB_BASE_URL}/transportLive/${encodeURIComponent(slotKey)}.json`, {
        cache: "no-store",
      });
      if (!res.ok) return null;
      return (await res.json()) as LiveBusRecord | null;
    } catch {
      return null;
    }
  }
}

async function writeOneLiveBus(slotKey: string, record: LiveBusRecord): Promise<void> {
  try {
    await rtdbPut(`transportLive/${slotKey}`, record);
    return;
  } catch (adminErr) {
    const res = await fetch(`${RTDB_BASE_URL}/transportLive/${encodeURIComponent(slotKey)}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    if (!res.ok) {
      throw adminErr instanceof Error
        ? adminErr
        : new Error(`Failed to persist live bus location (${res.status})`);
    }
  }
}

async function deleteOneLiveBus(slotKey: string): Promise<void> {
  try {
    await rtdbDelete(`transportLive/${slotKey}`);
    return;
  } catch {
    await fetch(`${RTDB_BASE_URL}/transportLive/${encodeURIComponent(slotKey)}.json`, {
      method: "DELETE",
    }).catch(() => undefined);
  }
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`transport_live_get_${ip}`, { limit: 240, windowMs: 60_000 });
  const rlHeaders = rateLimitHeaders(240, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: rlHeaders }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const routeKeyFilter = searchParams.get("routeKey") || "";

    const now = Date.now();
    const raw = await readAllLiveBuses();

    const buses = Object.values(raw)
      .filter((b) => {
        if (!b || typeof b.updatedAt !== "number") return false;
        if (now - b.updatedAt > STALE_LOCK_MS) return false;
        if (routeKeyFilter && b.routeKey !== routeKeyFilter) return false;
        return true;
      })
      .map((b) => {
        const dest = resolveDestinationCoords(b.routeName, b.direction);
        const distanceKm = Number(haversineKm(b.lat, b.lng, dest.lat, dest.lng).toFixed(2));
        const etaMinutes = estimateEtaMinutes(distanceKm, b.speedKmh);
        return {
          slotKey: b.slotKey,
          routeKey: b.routeKey,
          routeName: b.routeName,
          direction: b.direction,
          busNumber: b.busNumber,
          lat: b.lat,
          lng: b.lng,
          speedKmh: b.speedKmh ?? null,
          heading: b.heading ?? null,
          accuracy: b.accuracy ?? null,
          source: b.source || "web",
          startedAt: b.startedAt,
          updatedAt: b.updatedAt,
          distanceKm,
          etaMinutes,
          destination: dest,
        };
      });

    return NextResponse.json(
      { buses, serverTime: now },
      {
        status: 200,
        headers: {
          ...rlHeaders,
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/transport/live error:", err);
    return NextResponse.json(
      { buses: [], serverTime: Date.now() },
      { status: 200, headers: rlHeaders }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`transport_live_post_${ip}`, { limit: 60, windowMs: 60_000 });
  const rlHeaders = rateLimitHeaders(60, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Slow down GPS updates." },
      { status: 429, headers: rlHeaders }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as Partial<LiveBusRecord> | null;
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400, headers: rlHeaders }
      );
    }

    const slotKey = String(body.slotKey || "").trim();
    const sessionId = String(body.sessionId || "").trim();
    const routeKey = String(body.routeKey || "").trim();
    const routeName = String(body.routeName || "").trim();
    const direction = body.direction === "from_campus" ? "from_campus" : "from_home";
    const rawBus = String(body.busNumber ?? "1")
      .trim()
      .replace(/[^A-Za-z0-9\- ]/g, "")
      .slice(0, 20);
    const busNumber = rawBus || "1";
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!SLOT_KEY_RE.test(slotKey) || !sessionId || sessionId.length > 100 || !routeKey) {
      return NextResponse.json(
        { error: "Missing or invalid slotKey, routeKey, or sessionId." },
        { status: 400, headers: rlHeaders }
      );
    }

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180 ||
      (lat === 0 && lng === 0)
    ) {
      return NextResponse.json(
        { error: "Invalid GPS coordinates." },
        { status: 400, headers: rlHeaders }
      );
    }

    const now = Date.now();
    const existing = await readOneLiveBus(slotKey);

    if (
      existing &&
      typeof existing.updatedAt === "number" &&
      now - existing.updatedAt <= STALE_LOCK_MS &&
      existing.sessionId !== sessionId
    ) {
      return NextResponse.json(
        {
          error: "This bus is already being tracked by another passenger.",
          lockedByAnother: true,
        },
        { status: 409, headers: rlHeaders }
      );
    }

    const speedKmh =
      typeof body.speedKmh === "number" && Number.isFinite(body.speedKmh)
        ? Math.max(0, Math.min(140, Math.round(body.speedKmh)))
        : null;
    const heading =
      typeof body.heading === "number" && Number.isFinite(body.heading)
        ? Math.round(body.heading)
        : null;
    const accuracy =
      typeof body.accuracy === "number" && Number.isFinite(body.accuracy)
        ? Math.round(body.accuracy)
        : null;

    const record: LiveBusRecord = {
      slotKey,
      routeKey,
      routeName: routeName || routeKey,
      direction,
      busNumber,
      lat,
      lng,
      speedKmh,
      heading,
      accuracy,
      sessionId,
      source: body.source === "android" ? "android" : "web",
      startedAt:
        existing && existing.sessionId === sessionId ? existing.startedAt : now,
      updatedAt: now,
    };

    await writeOneLiveBus(slotKey, record);

    const dest = resolveDestinationCoords(record.routeName, record.direction);
    const distanceKm = Number(haversineKm(lat, lng, dest.lat, dest.lng).toFixed(2));
    const etaMinutes = estimateEtaMinutes(distanceKm, speedKmh);

    return NextResponse.json(
      {
        ok: true,
        slotKey,
        distanceKm,
        etaMinutes,
        destination: dest,
        updatedAt: now,
      },
      { status: 200, headers: rlHeaders }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update live bus location.";
    console.error("POST /api/transport/live error:", msg);
    return NextResponse.json(
      { error: msg },
      { status: 500, headers: rlHeaders }
    );
  }
}

export async function DELETE(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`transport_live_del_${ip}`, { limit: 60, windowMs: 60_000 });
  const rlHeaders = rateLimitHeaders(60, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: rlHeaders }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const slotKey = (searchParams.get("slotKey") || "").trim();
    const sessionId = (searchParams.get("sessionId") || "").trim();

    if (!SLOT_KEY_RE.test(slotKey) || !sessionId) {
      return NextResponse.json(
        { error: "Missing slotKey or sessionId." },
        { status: 400, headers: rlHeaders }
      );
    }

    const existing = await readOneLiveBus(slotKey);
    if (!existing) {
      return NextResponse.json({ ok: true }, { status: 200, headers: rlHeaders });
    }

    const isStale = Date.now() - (existing.updatedAt || 0) > STALE_LOCK_MS;
    if (existing.sessionId !== sessionId && !isStale) {
      return NextResponse.json(
        { error: "Cannot stop another passenger's active bus tracker." },
        { status: 403, headers: rlHeaders }
      );
    }

    await deleteOneLiveBus(slotKey);
    return NextResponse.json({ ok: true }, { status: 200, headers: rlHeaders });
  } catch (err) {
    console.error("DELETE /api/transport/live error:", err);
    return NextResponse.json(
      { error: "Failed to stop tracker." },
      { status: 500, headers: rlHeaders }
    );
  }
}
