"use client";

import React, { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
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

const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";

export default function LiveBusMap({
  buses,
  selectedSlotKey,
  destination,
  roadPolyline,
}: LiveBusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const styleLoadedRef = useRef<boolean>(false);
  const currentStyleRef = useRef<string>("");
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);
  const animFramesRef = useRef<Map<string, number>>(new Map());
  const hasFittedRef = useRef<string>("");
  const latestPolylineRef = useRef<[number, number][]>(roadPolyline);

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  latestPolylineRef.current = roadPolyline;

  const syncRouteLayer = (map: maplibregl.Map, pts: [number, number][]) => {
    if (!styleLoadedRef.current) return;
    const coords = pts.map(([lat, lng]) => [lng, lat]);
    const geojson: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features:
        coords.length >= 2
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: coords },
              },
            ]
          : [],
    };

    const existing = map.getSource("bus-route") as maplibregl.GeoJSONSource | undefined;
    if (existing) {
      existing.setData(geojson);
      return;
    }

    map.addSource("bus-route", { type: "geojson", data: geojson });
    map.addLayer({
      id: "bus-route-glow",
      type: "line",
      source: "bus-route",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#10b981",
        "line-width": 11,
        "line-opacity": 0.24,
      },
    });
    map.addLayer({
      id: "bus-route-line",
      type: "line",
      source: "bus-route",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#10b981",
        "line-width": 4.5,
        "line-opacity": 0.96,
      },
    });
  };

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const initialStyle = isDark ? STYLE_DARK : STYLE_LIGHT;
    currentStyleRef.current = initialStyle;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: initialStyle,
      center: [destination.lng, destination.lat],
      zoom: 13,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("style.load", () => {
      styleLoadedRef.current = true;
      syncRouteLayer(map, latestPolylineRef.current);
    });

    mapRef.current = map;

    return () => {
      animFramesRef.current.forEach((id) => cancelAnimationFrame(id));
      animFramesRef.current.clear();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      if (destMarkerRef.current) {
        destMarkerRef.current.remove();
        destMarkerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
      styleLoadedRef.current = false;
    };
  }, []);

  // Switch between Uber Dark & Pathao Light vector styles seamlessly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const nextStyle = isDark ? STYLE_DARK : STYLE_LIGHT;
    if (currentStyleRef.current !== nextStyle) {
      currentStyleRef.current = nextStyle;
      styleLoadedRef.current = false;
      map.setStyle(nextStyle);
    }
  }, [isDark]);

  // Render Uber/Pathao-style Destination pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destMarkerRef.current) {
      destMarkerRef.current.remove();
    }

    const el = document.createElement("div");
    el.style.pointerEvents = "none";
    el.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-50%);">
        <div style="background:#141413;color:#ffffff;border:1.5px solid rgba(255,255,255,.28);padding:4px 10px;border-radius:999px;font:700 11px system-ui;white-space:nowrap;box-shadow:0 8px 20px rgba(0,0,0,.45);margin-bottom:4px;">
          ${destination.label.split(",")[0]}
        </div>
        <div style="width:14px;height:14px;border-radius:999px;background:#141413;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(0,0,0,.5);"></div>
      </div>
    `;

    destMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "bottom" })
      .setLngLat([destination.lng, destination.lat])
      .addTo(map);
  }, [destination.lat, destination.lng, destination.label]);

  // Update road polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncRouteLayer(map, roadPolyline);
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

      const buildMarkerHtml = () => `
        <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
          <div style="background:${badgeColor};color:#ffffff;border:2px solid #ffffff;padding:3px 9px;border-radius:999px;font:800 11px system-ui;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45);margin-bottom:4px;">
            Bus ${bus.busNumber} · ${bus.etaMinutes}m
          </div>
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:18px;height:18px;">
            ${isSelected ? `<span style="position:absolute;width:28px;height:28px;border-radius:999px;background:${badgeColor};opacity:0.35;"></span>` : ""}
            <div style="width:15px;height:15px;border-radius:999px;background:${badgeColor};border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,.45);"></div>
          </div>
        </div>
      `;

      const existing = markersRef.current.get(bus.slotKey);
      if (!existing) {
        const el = document.createElement("div");
        el.innerHTML = buildMarkerHtml();
        const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([bus.lng, bus.lat])
          .addTo(map);
        markersRef.current.set(bus.slotKey, marker);
      } else {
        existing.getElement().innerHTML = buildMarkerHtml();
        const prev = existing.getLngLat();
        const startLng = prev.lng;
        const startLat = prev.lat;
        const deltaLng = bus.lng - startLng;
        const deltaLat = bus.lat - startLat;

        if (Math.abs(deltaLat) > 0.00001 || Math.abs(deltaLng) > 0.00001) {
          const prevFrame = animFramesRef.current.get(bus.slotKey);
          if (prevFrame) cancelAnimationFrame(prevFrame);
          const startTime = performance.now();
          const duration = 900;

          const tick = (now: number) => {
            const t = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            existing.setLngLat([startLng + deltaLng * eased, startLat + deltaLat * eased]);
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
      const bounds = new maplibregl.LngLatBounds();
      bounds.extend([destination.lng, destination.lat]);
      buses.forEach((b) => bounds.extend([b.lng, b.lat]));
      map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 700 });
    } else if (buses.length === 0 && hasFittedRef.current !== fitKey) {
      hasFittedRef.current = fitKey;
      map.flyTo({ center: [destination.lng, destination.lat], zoom: 13, duration: 500 });
    }
  }, [buses, selectedSlotKey, destination.lat, destination.lng]);

  return (
    <div className="relative h-[360px] sm:h-[460px] w-full overflow-hidden rounded-[18px] border border-[var(--bd)] bg-[#0E0E0D] shadow-inner">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
