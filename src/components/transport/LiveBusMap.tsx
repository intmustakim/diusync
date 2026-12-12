"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "next-themes";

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
  const hasFittedRef = useRef<string>("");

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [destination.lat, destination.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapRef.current = map;

    return () => {
      animFramesRef.current.forEach((id) => cancelAnimationFrame(id));
      animFramesRef.current.clear();
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Latest Google Maps tiles styled in Uber Dark / Pathao Light mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!tileLayerRef.current) {
      tileLayerRef.current = L.tileLayer(
        "https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}",
        {
          subdomains: ["0", "1", "2", "3"],
          maxZoom: 20,
        }
      ).addTo(map);
    }

    const tilePane = map.getPane("tilePane");
    if (tilePane) {
      tilePane.style.filter = isDark
        ? "invert(93%) hue-rotate(180deg) saturate(0.75) contrast(1.08) brightness(0.92)"
        : "saturate(0.98) contrast(1.03)";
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
      iconSize: [130, 44],
      iconAnchor: [65, 38],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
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

  // Dual-layer glowing emerald OSRM road route line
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
    }
  }, [roadPolyline]);

  // Smoothly animate bus markers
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
        iconSize: [110, 52],
        iconAnchor: [55, 38],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
            <div style="background:${badgeColor};color:#ffffff;border:2px solid #ffffff;padding:3px 9px;border-radius:999px;font:800 11px system-ui;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45);margin-bottom:4px;">
              Bus ${bus.busNumber} · ${bus.etaMinutes}m
            </div>
            <div style="position:relative;display:flex;align-items:center;justify-content:center;width:18px;height:18px;">
              ${isSelected ? `<span style="position:absolute;width:28px;height:28px;border-radius:999px;background:${badgeColor};opacity:0.35;"></span>` : ""}
              <div style="width:15px;height:15px;border-radius:999px;background:${badgeColor};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,.45);"></div>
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

    const fitKey = `${destination.lat},${destination.lng}_${buses.map((b) => b.slotKey).join(",")}`;
    if (buses.length > 0 && hasFittedRef.current !== fitKey) {
      hasFittedRef.current = fitKey;
      const bounds = L.latLngBounds([[destination.lat, destination.lng]]);
      buses.forEach((b) => bounds.extend([b.lat, b.lng]));
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 15 });
    } else if (buses.length === 0 && hasFittedRef.current !== fitKey) {
      hasFittedRef.current = fitKey;
      map.setView([destination.lat, destination.lng], 13);
    }
  }, [buses, selectedSlotKey, destination.lat, destination.lng]);

  return (
    <div className="relative h-[360px] sm:h-[460px] w-full overflow-hidden rounded-[18px] border border-[var(--bd)] bg-[var(--bg)] shadow-inner">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
