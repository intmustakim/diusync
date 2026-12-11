import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitHeaders } from "@/lib/rate-limit";
import { estimateEtaMinutes, haversineKm } from "@/lib/transport-geo";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`transport_eta_${ip}`, { limit: 60, windowMs: 60_000 });
  const rlHeaders = rateLimitHeaders(60, rl.remaining, rl.resetAt);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: rlHeaders }
    );
  }

  const { searchParams } = new URL(request.url);
  const oLat = Number(searchParams.get("originLat"));
  const oLng = Number(searchParams.get("originLng"));
  const dLat = Number(searchParams.get("destLat"));
  const dLng = Number(searchParams.get("destLng"));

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
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=full&geometries=geojson`;
    const res = await fetch(osrmUrl, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.ok) {
      const json = (await res.json()) as {
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: [number, number][] };
        }>;
      };
      const route = json?.routes?.[0];
      if (route && route.geometry?.coordinates?.length) {
        // GeoJSON is [lng, lat]; Leaflet expects [lat, lng]
        const coordinates: [number, number][] = route.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng]
        );
        const distanceKm = Number(((route.distance || 0) / 1000).toFixed(2));
        const durationMinutes = Math.max(1, Math.round((route.duration || 0) / 60));

        return NextResponse.json(
          {
            coordinates,
            distanceKm,
            durationMinutes,
            source: "osrm",
          },
          {
            status: 200,
            headers: {
              ...rlHeaders,
              "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
            },
          }
        );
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
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    }
  );
}
