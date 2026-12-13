"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Map,
  MapPin,
  ChevronDown,
  ArrowLeftRight,
  Bus,
} from "lucide-react";
import type { Route } from "./RouteDetails";
import { resolveDestinationCoords } from "@/lib/transport-geo";

const LiveBusMap = dynamic(() => import("./LiveBusMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-[var(--sub)] flex items-center justify-center text-xs text-[var(--mut)]">
      Loading live map…
    </div>
  ),
});

interface LiveBusEntry {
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
  source: "android" | "web";
  startedAt: number;
  updatedAt: number;
  distanceKm: number;
  etaMinutes: number;
  destination: { lat: number; lng: number; label: string };
}

interface LiveBusTrackerProps {
  regularRoutes: Route[];
  shuttleRoutes: Route[];
  fridayRoutes: Route[];
}

const ROUTE_STORAGE_KEY = "diusync_transport_fav_route_v2";

function formatCleanRouteOption(name: string): string {
  return name
    .replace(/^(?:Shuttle|Friday Schedule)\s*:\s*/i, "")
    .replace(/\s*<>\s*/g, " ↔ ")
    .replace(/\s*>\s*/g, " → ")
    .replace(/\s+/g, " ")
    .trim();
}

export function LiveBusTracker({
  regularRoutes,
  shuttleRoutes,
  fridayRoutes,
}: LiveBusTrackerProps) {
  const allRoutes = useMemo(() => {
    return [
      ...regularRoutes.map((r) => ({
        ...r,
        _group: "Regular",
        _key: `Regular_${r.id}`,
      })),
      ...shuttleRoutes.map((r) => ({
        ...r,
        _group: "Shuttle",
        _key: `Shuttle_${r.id}`,
      })),
      ...fridayRoutes.map((r) => ({
        ...r,
        _group: "Friday",
        _key: `Friday_${r.id}`,
      })),
    ];
  }, [regularRoutes, shuttleRoutes, fridayRoutes]);

  const [selectedRouteKey, setSelectedRouteKey] = useState<string>(
    () => allRoutes[0]?._key ?? ""
  );
  const [direction, setDirection] = useState<"from_home" | "from_campus">("from_home");
  const [selectedSlotKey, setSelectedSlotKey] = useState<string>("");

  const [liveBuses, setLiveBuses] = useState<LiveBusEntry[]>([]);
  const [roadPolyline, setRoadPolyline] = useState<[number, number][]>([]);
  const [osrmEta, setOsrmEta] = useState<{ distanceKm: number; durationMinutes: number } | null>(
    null
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ROUTE_STORAGE_KEY);
      if (saved) {
        const normalized = saved.replace(":", "_");
        if (allRoutes.some((r) => r._key === normalized)) {
          setSelectedRouteKey(normalized);
        }
      }
    } catch {
      // Ignore
    }
  }, [allRoutes]);

  const selectedRoute = useMemo(() => {
    return allRoutes.find((r) => r._key === selectedRouteKey) || allRoutes[0] || null;
  }, [allRoutes, selectedRouteKey]);

  const destination = useMemo(() => {
    return resolveDestinationCoords(selectedRoute?.name || "", direction);
  }, [selectedRoute?.name, direction]);

  const campusReturnLabel = useMemo(() => {
    const pt = resolveDestinationCoords(selectedRoute?.name || "", "from_campus");
    return pt.label.split("/")[0].split(",")[0].trim();
  }, [selectedRoute?.name]);

  // Poll /api/transport/live every 2.5s for 100% live movement
  const fetchLiveBuses = useCallback(async () => {
    if (!selectedRoute) return;
    try {
      const res = await fetch(
        `/api/transport/live?routeKey=${encodeURIComponent(selectedRoute._key)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = (await res.json()) as { buses?: LiveBusEntry[] };
      if (Array.isArray(json.buses)) {
        setLiveBuses(json.buses);
      }
    } catch {
      // Silent retry next tick
    }
  }, [selectedRoute]);

  useEffect(() => {
    void fetchLiveBuses();
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void fetchLiveBuses();
    }, 2500);
    return () => clearInterval(timer);
  }, [fetchLiveBuses]);

  const busesForDirection = useMemo(() => {
    return liveBuses.filter((b) => b.direction === direction);
  }, [liveBuses, direction]);

  const selectedBusLive = useMemo(() => {
    return (
      busesForDirection.find((b) => b.slotKey === selectedSlotKey) ||
      busesForDirection[0] ||
      null
    );
  }, [busesForDirection, selectedSlotKey]);

  // Fetch road polyline & OSRM ETA when selected bus moves
  useEffect(() => {
    if (!selectedBusLive) {
      setRoadPolyline([]);
      setOsrmEta(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadRoadEta = async () => {
      try {
        const res = await fetch(
          `/api/transport/route-eta?fromLat=${selectedBusLive.lat}&fromLng=${selectedBusLive.lng}&toLat=${destination.lat}&toLng=${destination.lng}&routeName=${encodeURIComponent(
            selectedRoute?.name || ""
          )}&direction=${encodeURIComponent(direction)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          distanceKm?: number;
          durationMinutes?: number;
          polyline?: [number, number][];
        };
        if (cancelled) return;
        if (Array.isArray(data.polyline)) {
          setRoadPolyline(data.polyline);
        }
        if (typeof data.distanceKm === "number" && typeof data.durationMinutes === "number") {
          setOsrmEta({
            distanceKm: data.distanceKm,
            durationMinutes: data.durationMinutes,
          });
        }
      } catch {
        // Silent fallback
      }
    };

    void loadRoadEta();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedBusLive?.lat, selectedBusLive?.lng, destination.lat, destination.lng]);

  if (!selectedRoute) return null;

  const googleMapsDirUrl = selectedBusLive
    ? `https://www.google.com/maps/dir/?api=1&origin=${selectedBusLive.lat},${selectedBusLive.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${selectedRoute.name} ${destination.label}`
      )}`;

  const liveCount = busesForDirection.length;
  const mapBuses = busesForDirection.map((b) => {
    const isSel = selectedBusLive?.slotKey === b.slotKey;
    return {
      slotKey: b.slotKey,
      busNumber: b.busNumber,
      lat: b.lat,
      lng: b.lng,
      speedKmh: b.speedKmh,
      heading: b.heading,
      etaMinutes: isSel && osrmEta ? osrmEta.durationMinutes : b.etaMinutes,
      distanceKm: isSel && osrmEta ? osrmEta.distanceKm : b.distanceKm,
      routeName: b.routeName,
    };
  });

  return (
    <div className="tr-mc">
      <div className="tr-mh">
        <span className="tr-ic">
          <Map className="i" />
        </span>
        <div>
          <h2>
            Live bus map &amp; ETA
            <span className={`tr-lc${liveCount > 0 ? " on" : ""}`}>
              {liveCount} LIVE
            </span>
          </h2>
          <p>Live bus positions &amp; road ETA shared from passengers on board</p>
        </div>

        <div className="tr-dr" role="group" aria-label="Map direction">
          <button
            type="button"
            aria-pressed={direction === "from_home"}
            onClick={() => setDirection("from_home")}
          >
            To campus (→ DSC)
          </button>
          <button
            type="button"
            aria-pressed={direction === "from_campus"}
            onClick={() => setDirection("from_campus")}
          >
            <ArrowLeftRight className="i" />
            From campus (DSC → {campusReturnLabel})
          </button>
        </div>
      </div>

      <div className="tr-mg">
        <div>
          <label htmlFor="mrs">Select route</label>
          <div className="tr-sw">
            <select
              id="mrs"
              value={selectedRoute._key}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedRouteKey(val);
                setSelectedSlotKey("");
                try {
                  localStorage.setItem(ROUTE_STORAGE_KEY, val);
                } catch {}
              }}
            >
              {regularRoutes.length > 0 && (
                <optgroup label="Regular">
                  {regularRoutes.map((r) => (
                    <option key={`Regular_${r.id}`} value={`Regular_${r.id}`}>
                      {formatCleanRouteOption(r.name)}
                    </option>
                  ))}
                </optgroup>
              )}
              {shuttleRoutes.length > 0 && (
                <optgroup label="Shuttle">
                  {shuttleRoutes.map((r) => (
                    <option key={`Shuttle_${r.id}`} value={`Shuttle_${r.id}`}>
                      {formatCleanRouteOption(r.name)}
                    </option>
                  ))}
                </optgroup>
              )}
              {fridayRoutes.length > 0 && (
                <optgroup label="Friday">
                  {fridayRoutes.map((r) => (
                    <option key={`Friday_${r.id}`} value={`Friday_${r.id}`}>
                      {formatCleanRouteOption(r.name)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <ChevronDown className="i" />
          </div>
        </div>

        <div>
          <label>Active buses on route</label>
          <div className="tr-ab">
            {busesForDirection.length > 0 ? (
              busesForDirection.map((b) => {
                const isSel = selectedBusLive?.slotKey === b.slotKey;
                const eta = isSel && osrmEta ? osrmEta.durationMinutes : b.etaMinutes;
                const spd = typeof b.speedKmh === "number" ? Math.round(b.speedKmh) : 24;
                const ago = Math.max(1, Math.round((nowMs - b.updatedAt) / 1000));
                return (
                  <button
                    key={b.slotKey}
                    type="button"
                    className="bs"
                    onClick={() => setSelectedSlotKey(b.slotKey)}
                  >
                    <i />
                    Bus {b.busNumber}
                    <span>
                      {spd} km/h · ETA {eta} min · updated {ago}s ago
                    </span>
                  </button>
                );
              })
            ) : (
              <span>No active buses sharing right now</span>
            )}
          </div>
        </div>
      </div>

      <div className="tr-map">
        <div className="dsc">
          <i />
          {selectedBusLive
            ? `Bus ${selectedBusLive.busNumber} · ~${
                osrmEta ? osrmEta.durationMinutes : selectedBusLive.etaMinutes
              } min (${osrmEta ? osrmEta.distanceKm : selectedBusLive.distanceKm} km)`
            : destination.label}
        </div>
        <LiveBusMap
          buses={mapBuses}
          selectedSlotKey={selectedBusLive?.slotKey || ""}
          destination={destination}
          roadPolyline={roadPolyline}
        />
      </div>

      <div className="tr-mf">
        <span className="w-msg">
          <MapPin className="i" />
          <span>
            {liveCount > 0
              ? "Live positions are shared by passengers using the DIUSync Tracker app."
              : "Waiting for a passenger on this route to share live from the DIUSync Tracker app."}
          </span>
        </span>
        <a
          className="tr-mb"
          href={googleMapsDirUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Map className="i" />
          Open in Google Maps
        </a>
        <a
          className="tr-mb g"
          href="/downloads/diusync-bus-tracker.apk"
          download="DIUSync-Bus-Tracker.apk"
        >
          <Bus className="i" />
          Share via Android app (.apk)
        </a>
      </div>
    </div>
  );
}
