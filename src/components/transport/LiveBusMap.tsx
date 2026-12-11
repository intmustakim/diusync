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

  // Sync 100% free OpenStreetMap tiles (no API key required) + dark-mode CSS filter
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
        ? "invert(100%) hue-rotate(180deg) brightness(94%) contrast(90%)"
        : "none";
    }
  }, [isDark]);

  // Render Destination pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
    }

    const destIcon = L.divIcon({
      className: "",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: `<div style="width:28px;height:28px;border-radius:999px;background:#141413;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:800 11px system-ui;">D</div>`,
    });

    destMarkerRef.current = L.marker([destination.lat, destination.lng], {
      icon: destIcon,
    })
      .bindPopup(`<b>Destination</b><br/>${destination.label}`)
      .addTo(map);
  }, [destination.lat, destination.lng, destination.label]);

  // Render Road Polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    if (roadPolyline.length >= 2) {
      polylineRef.current = L.polyline(roadPolyline, {
        color: "#10b981",
        weight: 5,
        opacity: 0.85,
        lineJoin: "round",
        lineCap: "round",
      }).addTo(map);
    }
  }, [roadPolyline]);

  // Smoothly animate bus markers (Uber/Pathao interpolation)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeKeys = new Set(buses.map((b) => b.slotKey));

    // Remove markers that are no longer active
    for (const [key, marker] of markersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        const frame = animFramesRef.current.get(key);
        if (frame) cancelAnimationFrame(frame);
        animFramesRef.current.delete(key);
        marker.remove();
        markersRef.current.delete(key);
      }
    }

    // Add or smoothly slide active bus markers
    for (const bus of buses) {
      const isSelected = bus.slotKey === selectedSlotKey;
      const bg = isSelected ? "#10b981" : "#3b82f6";
      const badgeLabel = String(bus.busNumber || "1").slice(0, 4);
      const busIcon = L.divIcon({
        className: "",
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        html: `
          <div style="position:relative;width:44px;height:44px;display:grid;place-items:center;">
            <span style="position:absolute;inset:2px;border-radius:999px;background:${bg};opacity:0.25;"></span>
            <div style="min-width:32px;height:32px;padding:0 6px;border-radius:999px;background:${bg};border:3px solid #ffffff;box-shadow:0 6px 16px rgba(0,0,0,.35);display:grid;place-items:center;color:#ffffff;font:800 10px system-ui;white-space:nowrap;">
              ${badgeLabel}
            </div>
          </div>
        `,
      });

      const existing = markersRef.current.get(bus.slotKey);
      if (!existing) {
        const marker = L.marker([bus.lat, bus.lng], {
          icon: busIcon,
          zIndexOffset: isSelected ? 500 : 100,
        })
          .bindPopup(
            `<b>Bus ${bus.busNumber}</b><br/>~${bus.etaMinutes} min (${bus.distanceKm} km)`
          )
          .addTo(map);
        markersRef.current.set(bus.slotKey, marker);
      } else {
        existing.setIcon(busIcon);
        existing.setZIndexOffset(isSelected ? 500 : 100);
        existing.setPopupContent(
          `<b>Bus ${bus.busNumber}</b><br/>~${bus.etaMinutes} min (${bus.distanceKm} km)`
        );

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

    // Auto-fit bounds when switching selected bus or first live signal
    const selectedBus = buses.find((b) => b.slotKey === selectedSlotKey) || buses[0];
    const fitSignature = selectedBus ? `${selectedBus.slotKey}` : `dest:${destination.lat},${destination.lng}`;

    if (hasFittedRef.current !== fitSignature) {
      hasFittedRef.current = fitSignature;
      if (selectedBus) {
        const bounds = L.latLngBounds(
          [selectedBus.lat, selectedBus.lng],
          [destination.lat, destination.lng]
        );
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
      } else {
        map.setView([destination.lat, destination.lng], 13);
      }
    }
  }, [buses, selectedSlotKey, destination.lat, destination.lng]);

  return (
    <div
      ref={containerRef}
      className="h-[320px] sm:h-[420px] w-full rounded-[14px] overflow-hidden border border-[var(--bd)] bg-[var(--bg)] relative z-0"
    />
  );
}
