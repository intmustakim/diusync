import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";
import {
  estimateEtaMinutes,
  getBusCorridorWaypoints,
  haversineKm,
} from "@/lib/transport-geo";

interface OsrmStep {
  name?: string;
  ref?: string;
  distance?: number;
}

interface OsrmRoute {
  distance?: number;
  duration?: number;
  geometry?: { coordinates?: [number, number][] };
  legs?: Array<{ steps?: OsrmStep[] }>;
}

function scoreBusRoute(route: OsrmRoute): number {
  let score = 0;
  const legs = route.legs || [];
  for (const leg of legs) {
    for (const step of leg.steps || []) {
      const name = `${step.ref || ""} ${step.name || ""}`.toLowerCase();
      const dist = step.distance || 0;
      if (/\b(n\d+|r\d+|z\d+|highway|sarak|ave|avenue|flyover|beribadh|ring)\b/i.test(name)) {
        score += dist * 2;
      } else if (/\b(lane|goli|by-lane|alley|block|sector|road\s*\d+)\b/i.test(name)) {
        score -= dist * 1.5;
      } else if (!name.trim() && dist < 250) {
        score -= dist * 0.5;
      }
    }
  }
  return score;
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`transport_eta_${ip}`, { limit: 120, windowMs: 60_000 });
  const rlHeaders = rateLimitHeaders(120, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: rlHeaders }
    );
  }

  const { searchParams } = new URL(request.url);
  const oLat = Number(searchParams.get("fromLat") ?? searchParams.get("originLat"));
  const oLng = Number(searchParams.get("fromLng") ?? searchParams.get("originLng"));
  const dLat = Number(searchParams.get("toLat") ?? searchParams.get("destLat"));
  const dLng = Number(searchParams.get("toLng") ?? searchParams.get("destLng"));
  const routeName = searchParams.get("routeName") || "";
  const direction = searchParams.get("direction") === "from_campus" ? "from_campus" : "from_home";

  if (
    !Number.isFinite(oLat) ||
    !Number.isFinite(oLng) ||
    !Number.isFinite(dLat) ||
    !Number.isFinite(dLng)
  ) {
    return NextResponse.json(
      { error: "Invalid coordinates." },
      { status: 400, headers: rlHeaders }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const waypoints = getBusCorridorWaypoints(routeName, direction, oLat, oLng, dLat, dLng);
    const coordParts = [
      `${oLng},${oLat}`,
      ...waypoints.map(([wLat, wLng]) => `${wLng},${wLat}`),
      `${dLng},${dLat}`,
    ];
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordParts.join(
      ";"
    )}?overview=full&geometries=geojson&alternatives=true&steps=true`;

    const res = await fetch(osrmUrl, {
      cache: "no-store",
      signal: controller.signal,
    });

    if (res.ok) {
      const json = (await res.json()) as { routes?: OsrmRoute[] };
      const routes = json?.routes || [];
      if (routes.length > 0) {
        // Prefer routes that stay on major arterial highways rather than narrow alleys
        const bestRoute = [...routes].sort((a, b) => scoreBusRoute(b) - scoreBusRoute(a))[0];
        if (bestRoute && bestRoute.geometry?.coordinates?.length) {
          const polyline: [number, number][] = bestRoute.geometry.coordinates.map(
            ([lng, lat]) => [lat, lng]
          );
          const distanceKm = Number(((bestRoute.distance || 0) / 1000).toFixed(2));
          const durationMinutes = Math.max(1, Math.round((bestRoute.duration || 0) / 60));

          return NextResponse.json(
            {
              polyline,
              coordinates: polyline,
              distanceKm,
              durationMinutes,
              source: "osrm-bus-corridor",
            },
            {
              status: 200,
              headers: {
                ...rlHeaders,
                "Cache-Control": "public, s-maxage=10, stale-while-revalidate=20",
              },
            }
          );
        }
      }
    }
  } catch {
    // Fallback below
  } finally {
    clearTimeout(timer);
  }

  const straightKm = Number(haversineKm(oLat, oLng, dLat, dLng).toFixed(2));
  const etaMins = estimateEtaMinutes(straightKm, null);

  return NextResponse.json(
    {
      polyline: [
        [oLat, oLng],
        [dLat, dLng],
      ],
      coordinates: [
        [oLat, oLng],
        [dLat, dLng],
      ],
      distanceKm: straightKm,
      durationMinutes: etaMins,
      source: "fallback",
    },
    {
      status: 200,
      headers: {
        ...rlHeaders,
        "Cache-Control": "public, s-maxage=10, stale-while-revalidate=20",
      },
    }
  );
}
