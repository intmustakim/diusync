"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "next-themes";
import { LocateFixed } from "lucide-react";

export interface MapBusPoint {
  slotKey: string;
  busNumber: string | number;
  lat: number;
  lng: number;
  speedKmh?: number | null;
  heading?: number | null;
  etaMinutes: number;
  distanceKm: number;
  routeName: string;
}

interface LiveBusMapProps {
  buses: MapBusPoint[];
  selectedSlotKey: string;
  destination: { lat: number; lng: number; label: string };
  roadPolyline: [number, number][];
}

// Restrict map viewport strictly to Dhaka Division
const DHAKA_DIVISION_BOUNDS: L.LatLngBoundsExpression = [
  [23.0, 89.6],
  [24.6, 91.15],
];

// Rolls over every 7 days so browser/CDN fetches updated Google Maps tiles automatically
const SEVEN_DAY_VERSION = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));

export default function LiveBusMap({
  buses,
  selectedSlotKey,
  destination,
  roadPolyline,
}: LiveBusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const destMarkerRef = useRef<L.Marker | null>(null);
  const glowLineRef = useRef<L.Polyline | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const animFramesRef = useRef<Map<string, number>>(new Map());
  const followModeRef = useRef<boolean>(true);
  const hasInitialFitRef = useRef<string>("");
  const hasFittedPathRef = useRef<string>("");

  const [isFollowing, setIsFollowing] = useState(true);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // Initialize Leaflet map once (no +/- zoom buttons; pinch & wheel zoom enabled)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [destination.lat, destination.lng],
      zoom: 14,
      minZoom: 10,
      maxZoom: 20,
      maxBounds: DHAKA_DIVISION_BOUNDS,
      maxBoundsViscosity: 0.9,
      zoomControl: false,
      attributionControl: false,
    });

    map.on("dragstart", () => {
      followModeRef.current = false;
      setIsFollowing(false);
    });

    mapRef.current = map;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      clearTimeout(timer);
      ro.disconnect();
      animFramesRef.current.forEach((id) => cancelAnimationFrame(id));
      animFramesRef.current.clear();
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Latest Google Maps tiles (7-day auto-refresh) styled in Uber Dark / Pathao Light mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!tileLayerRef.current) {
      tileLayerRef.current = L.tileLayer(
        `https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}&v=${SEVEN_DAY_VERSION}`,
        {
          subdomains: ["0", "1", "2", "3"],
          maxZoom: 20,
          minZoom: 10,
        }
      ).addTo(map);
    }

    const tilePane = map.getPane("tilePane");
    if (tilePane) {
      tilePane.style.filter = isDark
        ? "invert(94%) hue-rotate(180deg) saturate(0.45) contrast(1.06) brightness(0.88)"
        : "saturate(0.96) contrast(1.04)";
    }
  }, [isDark]);

  // Render Uber/Pathao-style Destination pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
    }

    const destIcon = L.divIcon({
      className: "",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;transform:translate(-50%,calc(-100% + 7px));width:max-content;">
          <div style="background:#141413;color:#ffffff;border:1.5px solid rgba(255,255,255,.28);padding:4px 10px;border-radius:999px;font:700 11px system-ui;white-space:nowrap;box-shadow:0 8px 20px rgba(0,0,0,.45);margin-bottom:4px;">
            ${destination.label.split(",")[0]}
          </div>
          <div style="width:14px;height:14px;border-radius:999px;background:#141413;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,.5);"></div>
        </div>
      `,
    });

    destMarkerRef.current = L.marker([destination.lat, destination.lng], {
      icon: destIcon,
    }).addTo(map);
  }, [destination.lat, destination.lng, destination.label]);

  // Dual-layer glowing emerald OSRM road route line & center path on first load
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (glowLineRef.current) {
      glowLineRef.current.remove();
      glowLineRef.current = null;
    }
    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    if (roadPolyline.length >= 2) {
      glowLineRef.current = L.polyline(roadPolyline, {
        color: "#10b981",
        weight: 11,
        opacity: 0.24,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      polylineRef.current = L.polyline(roadPolyline, {
        color: "#10b981",
        weight: 4.5,
        opacity: 0.96,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      const pathKey = `${selectedSlotKey}_${destination.lat},${destination.lng}`;
      if (hasFittedPathRef.current !== pathKey && followModeRef.current) {
        hasFittedPathRef.current = pathKey;
        map.fitBounds(polylineRef.current.getBounds(), {
          padding: [50, 50],
          maxZoom: 15,
          animate: true,
        });
      }
    }
  }, [roadPolyline, selectedSlotKey, destination.lat, destination.lng]);

  // Smoothly animate bus markers & keep active bus locked in center (Uber/Pathao Follow Mode)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeKeys = new Set(buses.map((b) => b.slotKey));

    for (const [key, marker] of markersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        const frame = animFramesRef.current.get(key);
        if (frame) cancelAnimationFrame(frame);
        animFramesRef.current.delete(key);
        marker.remove();
        markersRef.current.delete(key);
      }
    }

    buses.forEach((bus) => {
      const isSelected = bus.slotKey === selectedSlotKey || buses.length === 1;
      const badgeColor = isSelected ? "#10b981" : "#38bdf8";

      const icon = L.divIcon({
        className: "",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translate(-50%,calc(-100% + 10px));width:max-content;">
            <div style="background:${badgeColor};color:#ffffff;border:2px solid #ffffff;padding:3px 10px;border-radius:999px;font:800 11px system-ui;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45);margin-bottom:4px;">
              Bus ${bus.busNumber} · ${bus.etaMinutes}m
            </div>
            <div style="position:relative;display:flex;align-items:center;justify-content:center;width:20px;height:20px;">
              ${isSelected ? `<span style="position:absolute;width:32px;height:32px;border-radius:999px;background:${badgeColor};opacity:0.32;"></span>` : ""}
              <div style="width:16px;height:16px;border-radius:999px;background:${badgeColor};border:2.5px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,.5);"></div>
            </div>
          </div>
        `,
      });

      const existing = markersRef.current.get(bus.slotKey);
      if (!existing) {
        const marker = L.marker([bus.lat, bus.lng], { icon }).addTo(map);
        markersRef.current.set(bus.slotKey, marker);
      } else {
        existing.setIcon(icon);
        const prev = existing.getLatLng();
        const startLat = prev.lat;
        const startLng = prev.lng;
        const deltaLat = bus.lat - startLat;
        const deltaLng = bus.lng - startLng;

        if (Math.abs(deltaLat) > 0.00001 || Math.abs(deltaLng) > 0.00001) {
          const prevFrame = animFramesRef.current.get(bus.slotKey);
          if (prevFrame) cancelAnimationFrame(prevFrame);
          const startTime = performance.now();
          const duration = 850;

          const tick = (now: number) => {
            const t = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            existing.setLatLng([startLat + deltaLat * eased, startLng + deltaLng * eased]);
            if (t < 1) {
              animFramesRef.current.set(bus.slotKey, requestAnimationFrame(tick));
            }
          };
          animFramesRef.current.set(bus.slotKey, requestAnimationFrame(tick));
        }
      }
    });

    const focusBus = buses.find((b) => b.slotKey === selectedSlotKey) || buses[0] || null;

    if (focusBus) {
      const firstKey = `${destination.lat},${destination.lng}_${focusBus.slotKey}`;
      if (hasInitialFitRef.current !== firstKey) {
        hasInitialFitRef.current = firstKey;
        followModeRef.current = true;
        setIsFollowing(true);
        const bounds = L.latLngBounds([
          [focusBus.lat, focusBus.lng],
          [destination.lat, destination.lng],
        ]);
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 15, animate: true });
      } else if (followModeRef.current) {
        map.panTo([focusBus.lat, focusBus.lng], {
          animate: true,
          duration: 0.8,
          easeLinearity: 0.25,
        });
      }
    } else {
      const destKey = `dest_${destination.lat},${destination.lng}`;
      if (hasInitialFitRef.current !== destKey) {
        hasInitialFitRef.current = destKey;
        map.setView([destination.lat, destination.lng], 14, { animate: true });
      }
    }
  }, [buses, selectedSlotKey, destination.lat, destination.lng]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    followModeRef.current = true;
    setIsFollowing(true);
    const focusBus = buses.find((b) => b.slotKey === selectedSlotKey) || buses[0];
    if (focusBus) {
      map.setView([focusBus.lat, focusBus.lng], Math.max(map.getZoom(), 15), {
        animate: true,
      });
    } else {
      map.setView([destination.lat, destination.lng], 14, { animate: true });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--sub)]">
      <div ref={containerRef} className="h-full w-full" />
      {!isFollowing && (
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Re-center map"
          title="Re-center"
          className="absolute bottom-3 right-3 z-[450] flex h-10 w-10 items-center justify-center rounded-full border border-[var(--bd)] bg-[var(--card)]/95 text-[var(--fg)] shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
        >
          <LocateFixed className="h-4 w-4 text-emerald-500" />
        </button>
      )}
    </div>
  );
}
