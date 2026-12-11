"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Navigation,
  MapPin,
  Clock,
  ExternalLink,
  Smartphone,
  Radio,
  ArrowRightLeft,
  Gauge,
} from "lucide-react";
import type { Route } from "./RouteDetails";
import { resolveDestinationCoords } from "@/lib/transport-geo";

const LiveBusMap = dynamic(() => import("./LiveBusMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] sm:h-[420px] w-full rounded-[14px] border border-[var(--bd)] bg-[var(--bg)] flex items-center justify-center text-xs text-[var(--mut)]">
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
  const [busInput, setBusInput] = useState<string>("1");

  const normalizedBusNo = useMemo(() => {
    const clean = busInput.trim().replace(/[^A-Za-z0-9\- ]/g, "").slice(0, 20);
    return clean || "1";
  }, [busInput]);

  const sanitizedBusSlug = useMemo(() => {
    return normalizedBusNo.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "1";
  }, [normalizedBusNo]);

  const [liveBuses, setLiveBuses] = useState<LiveBusEntry[]>([]);
  const [roadPolyline, setRoadPolyline] = useState<[number, number][]>([]);
  const [osrmEta, setOsrmEta] = useState<{ distanceKm: number; durationMinutes: number } | null>(
    null
  );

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

  const activeSlotKey = selectedRoute
    ? `${selectedRoute._key}__${direction}__bus_${sanitizedBusSlug}`
    : "";

  const destination = useMemo(() => {
    return resolveDestinationCoords(selectedRoute?.name || "", direction);
  }, [selectedRoute?.name, direction]);

  // Poll /api/transport/live every 5s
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
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchLiveBuses]);

  const busesForDirection = useMemo(() => {
    return liveBuses.filter((b) => b.direction === direction);
  }, [liveBuses, direction]);

  const selectedBusLive = useMemo(() => {
    return (
      busesForDirection.find(
        (b) =>
          b.slotKey === activeSlotKey ||
          String(b.busNumber).toLowerCase() === normalizedBusNo.toLowerCase()
      ) ||
      busesForDirection[0] ||
      null
    );
  }, [busesForDirection, activeSlotKey, normalizedBusNo]);

  // Fetch road polyline & OSRM ETA when selected bus moves
  useEffect(() => {
    if (!selectedBusLive) {
      setRoadPolyline([]);
      setOsrmEta(null);
      return;
    }

    let cancelled = false;
    const url = `/api/transport/route-eta?originLat=${selectedBusLive.lat}&originLng=${selectedBusLive.lng}&destLat=${destination.lat}&destLng=${destination.lng}`;

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (json: {
          coordinates?: [number, number][];
          distanceKm?: number;
          durationMinutes?: number;
        } | null) => {
          if (cancelled || !json) return;
          if (Array.isArray(json.coordinates)) {
            setRoadPolyline(json.coordinates);
          }
          if (
            typeof json.distanceKm === "number" &&
            typeof json.durationMinutes === "number"
          ) {
            setOsrmEta({
              distanceKm: json.distanceKm,
              durationMinutes: json.durationMinutes,
            });
          }
        }
      )
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [
    selectedBusLive?.lat,
    selectedBusLive?.lng,
    destination.lat,
    destination.lng,
  ]);

  if (!selectedRoute || allRoutes.length === 0) return null;

  const displayEta = osrmEta?.durationMinutes ?? selectedBusLive?.etaMinutes ?? null;
  const displayDistance = osrmEta?.distanceKm ?? selectedBusLive?.distanceKm ?? null;
  const googleMapsUrl = selectedBusLive
    ? `https://www.google.com/maps/dir/?api=1&origin=${selectedBusLive.lat},${selectedBusLive.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${destination.lat},${destination.lng}`;

  return (
    <section
      aria-label="Live Bus Map & GPS Tracking"
      className="mb-6 rounded-[20px] border border-[var(--bd)] bg-[var(--sub)] p-4 sm:p-5 space-y-4"
    >
      {/* Header & Direction */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500 text-white">
            <Navigation className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--fg)]">Live Bus Map &amp; ETA</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--bd)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                {busesForDirection.length} LIVE
              </span>
            </div>
            <p className="text-xs text-[var(--mut)]">
              Track live bus movement &amp; road ETA shared from the DIUSync Tracker App
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-[10px] border border-[var(--bd)] bg-[var(--bg)] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDirection("from_home")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              direction === "from_home"
                ? "bg-[var(--pri)] text-[var(--onpri)]"
                : "text-[var(--mut)] hover:text-[var(--fg)]"
            }`}
          >
            To Campus
          </button>
          <button
            type="button"
            onClick={() => setDirection("from_campus")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              direction === "from_campus"
                ? "bg-[var(--pri)] text-[var(--onpri)]"
                : "text-[var(--mut)] hover:text-[var(--fg)]"
            }`}
          >
            <ArrowRightLeft className="h-3 w-3" />
            From Campus
          </button>
        </div>
      </div>

      {/* Route Dropdown + Bus Number Lookup */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-end">
        <div className="lg:col-span-6">
          <label
            htmlFor="live-bus-route"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--mut)]"
          >
            Select Route
          </label>
          <select
            id="live-bus-route"
            value={selectedRoute._key}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedRouteKey(val);
              try {
                localStorage.setItem(ROUTE_STORAGE_KEY, val);
              } catch {}
            }}
            className="w-full rounded-[10px] border border-[var(--bd)] bg-[var(--bg)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
          >
            {allRoutes.map((r) => (
              <option key={r._key} value={r._key}>
                [{r._group}] {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-6">
          <label
            htmlFor="live-bus-number"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--mut)]"
          >
            Filter by Bus Number / Code
          </label>
          <div className="flex items-center gap-2">
            <input
              id="live-bus-number"
              type="text"
              value={busInput}
              onChange={(e) => setBusInput(e.target.value)}
              placeholder="e.g. 1, 2, 12, Surjomukhi"
              className="flex-1 min-w-0 rounded-[10px] border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)] outline-none focus:border-[var(--fg)]"
            />
            {(["1", "2", "3"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBusInput(preset)}
                className={`rounded-[10px] border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  normalizedBusNo === preset
                    ? "border-[var(--fg)] bg-[var(--pri)] text-[var(--onpri)]"
                    : "border-[var(--bd)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--mut)]"
                }`}
              >
                #{preset}
              </button>
            ))}
          </div>
          {busesForDirection.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--mut)]">Active on route:</span>
              {busesForDirection.map((b) => (
                <button
                  key={b.slotKey}
                  type="button"
                  onClick={() => setBusInput(String(b.busNumber))}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                    selectedBusLive?.slotKey === b.slotKey
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                      : "border-[var(--bd)] bg-[var(--bg)] text-[var(--fg)]"
                  }`}
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Bus {b.busNumber} · {b.etaMinutes}m
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Big Interactive Live Map */}
      <LiveBusMap
        buses={busesForDirection}
        selectedSlotKey={selectedBusLive?.slotKey || activeSlotKey}
        destination={destination}
        roadPolyline={roadPolyline}
      />

      {/* Live ETA Telemetry + Google Maps Sync + Android App Download */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-center rounded-[14px] border border-[var(--bd)] bg-[var(--bg)] p-3.5 sm:p-4">
        <div className="lg:col-span-7 space-y-1">
          {selectedBusLive ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-500">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Bus {selectedBusLive.busNumber} Live
                </span>
                <span className="text-xs font-bold text-[var(--fg)]">
                  ~{displayEta} min away
                </span>
                <span className="text-xs text-[var(--mut)]">
                  ({displayDistance} km to {destination.label})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--mut)]">
                {typeof selectedBusLive.speedKmh === "number" && (
                  <span className="inline-flex items-center gap-1">
                    <Gauge className="h-3 w-3" />
                    {selectedBusLive.speedKmh} km/h
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Updated {Math.max(1, Math.round((Date.now() - selectedBusLive.updatedAt) / 1000))}s ago
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[var(--mut)]">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>
                No live bus active on this route right now. On the bus? Share live from the Android Tracker App.
              </span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-wrap items-center justify-start lg:justify-end gap-2">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--bd)] bg-[var(--sub)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--mut)] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in Google Maps
          </a>

          <a
            href="/downloads/diusync-bus-tracker.apk"
            download
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
            title="Download Android app to share bus location in background"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Share via Android App (.apk)
          </a>
        </div>
      </div>
    </section>
  );
}
