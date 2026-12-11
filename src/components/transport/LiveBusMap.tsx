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

  // Sync 100% free OpenStreetMap tiles + clean slate-dark CSS filter
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!tileLayerRef.current) {
      tileLayerRef.current = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { maxZoom: 19 }
      ).addTo(map);
    }

    const tilePane = map.getPane("tilePane");
    if (tilePane) {
      tilePane.style.filter = isDark
        ? "saturate(0.45) invert(92%) hue-rotate(180deg) brightness(0.95) contrast(1.08)"
        : "saturate(0.85) contrast(1.03)";
    }
  }, [isDark]);

  // Render premium Destination pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
    }

    const destIcon = L.divIcon({
      className: "",
      iconSize: [120, 42],
      iconAnchor: [60, 36],
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
          <div style="background:#141413;color:#ffffff;border:1.5px solid rgba(255,255,255,.25);padding:3px 9px;border-radius:999px;font:700 10.5px system-ui;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.35);margin-bottom:4px;">
            ${destination.label.split(",")[0]}
          </div>
          <div style="width:14px;height:14px;border-radius:999px;background:#141413;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,.45);"></div>
        </div>
      `,
    });

    destMarkerRef.current = L.marker([destination.lat, destination.lng], {
      icon: destIcon,
    }).addTo(map);
  }, [destination.lat, destination.lng, destination.label]);

  // Render Dual-layer Uber/Pathao-style Road Polyline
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
        opacity: 0.22,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);

      polylineRef.current = L.polyline(roadPolyline, {
        color: "#10b981",
        weight: 4.5,
        opacity: 0.95,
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

    for (const bus of buses) {
      const isSelected = bus.slotKey === selectedSlotKey;
      const accent = isSelected ? "#10b981" : "#3b82f6";
      const badgeLabel = String(bus.busNumber || "1").slice(0, 10);
      const busIcon = L.divIcon({
        className: "",
        iconSize: [96, 52],
        iconAnchor: [48, 34],
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;">
            <div style="background:${accent};color:#ffffff;border:2px solid #ffffff;padding:3px 9px;border-radius:999px;font:800 10.5px system-ui;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.35);margin-bottom:3px;display:flex;align-items:center;gap:4px;">
              <span>Bus ${badgeLabel}</span>
              <span style="opacity:.85;font-weight:700;">· ${bus.etaMinutes}m</span>
            </div>
            <div style="position:relative;width:18px;height:18px;display:grid;place-items:center;">
              <span style="position:absolute;inset:-5px;border-radius:999px;background:${accent};opacity:0.28;"></span>
              <div style="width:14px;height:14px;border-radius:999px;background:${accent};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,.4);"></div>
            </div>
          </div>
        `,
      });

      const existing = markersRef.current.get(bus.slotKey);
      if (!existing) {
        const marker = L.marker([bus.lat, bus.lng], {
          icon: busIcon,
          zIndexOffset: isSelected ? 500 : 100,
        }).addTo(map);
        markersRef.current.set(bus.slotKey, marker);
      } else {
        existing.setIcon(busIcon);
        existing.setZIndexOffset(isSelected ? 500 : 100);

        const from = existing.getLatLng();
        const toLat = bus.lat;
        const toLng = bus.lng;
        if (Math.abs(from.lat - toLat) > 0.00001 || Math.abs(from.lng - toLng) > 0.00001) {
          const prevFrame = animFramesRef.current.get(bus.slotKey);
          if (prevFrame) cancelAnimationFrame(prevFrame);

          const startTime = performance.now();
          const duration = 1000;
          const step = (now: number) => {
            const t = Math.min(1, (now - startTime) / duration);
            const eased = t * (2 - t);
            const curLat = from.lat + (toLat - from.lat) * eased;
            const curLng = from.lng + (toLng - from.lng) * eased;
            existing.setLatLng([curLat, curLng]);
            if (t < 1) {
              animFramesRef.current.set(bus.slotKey, requestAnimationFrame(step));
            }
          };
          animFramesRef.current.set(bus.slotKey, requestAnimationFrame(step));
        }
      }
    }

    const selectedBus = buses.find((b) => b.slotKey === selectedSlotKey) || buses[0];
    const fitSignature = selectedBus
      ? `${selectedBus.slotKey}`
      : `dest:${destination.lat},${destination.lng}`;

    if (hasFittedRef.current !== fitSignature) {
      hasFittedRef.current = fitSignature;
      if (selectedBus) {
        const bounds = L.latLngBounds(
          [selectedBus.lat, selectedBus.lng],
          [destination.lat, destination.lng]
        );
        map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15 });
      } else {
        map.setView([destination.lat, destination.lng], 13);
      }
    }
  }, [buses, selectedSlotKey, destination.lat, destination.lng]);

  return (
    <div
      ref={containerRef}
      className="h-[340px] sm:h-[440px] w-full rounded-[16px] overflow-hidden border border-[var(--bd)] bg-[var(--bg)] relative z-0"
    />
  );
}
