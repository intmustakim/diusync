"use client";

import { useEffect, useState } from "react";
import { Bus, AlertCircle, RefreshCw } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Accordion } from "@/components/ui/accordion";
import { ref, get } from "firebase/database";
import { db } from "@/lib/firebase";
import { fetchDbRest } from "@/lib/db";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHeader } from "@/components/transport/PageHeader";
import { TransportTabsList } from "@/components/transport/TransportTabs";
import { RouteCard } from "@/components/transport/RouteCard";
import { GuideCards } from "@/components/transport/GuideCards";
import { KeyGuidelines } from "@/components/transport/KeyGuidelines";
import { NextBusCountdown } from "@/components/transport/NextBusCountdown";
import { LiveBusTracker } from "@/components/transport/LiveBusTracker";
import type { Route } from "@/components/transport/RouteDetails";
import "./transport.css";

interface TransportData {
  status: boolean;
  title: string;
  semester: string;
  message: string;
  data: {
    regular_road: Route[];
    shuttle_road: Route[];
    friday_road: Route[];
  };
}

export default function TransportPage() {
  const [data, setData] = useState<TransportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const cached = localStorage.getItem("diusync_transport_v1");
      if (cached) {
        const parsed = JSON.parse(cached) as TransportData;
        if (parsed?.data) {
          setData(parsed);
          setLoading(false);
        }
      }
    } catch {}
    fetchData();
  }, []);

  const fetchData = async () => {
    setError(null);
    let hasCached = false;
    try {
      hasCached = !!localStorage.getItem("diusync_transport_v1");
    } catch {}
    if (!hasCached) setLoading(true);
    let lastError: unknown = null;

    const saveCache = (val: TransportData) => {
      try {
        localStorage.setItem("diusync_transport_v1", JSON.stringify(val));
      } catch {}
    };

    // 1. Try Firebase Client SDK with a short timeout so slow/blocked WebSockets fail fast to REST
    try {
      const dbRef = ref(db, "transportData/transport");
      const snapshot = await Promise.race([
        get(dbRef),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Transport DB read timed out")), 1200)
        ),
      ]);
      if (snapshot.exists()) {
        const val = snapshot.val();
        if (val?.data) {
          setData(val);
          saveCache(val);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      lastError = err;
    }

    // 2. Fallback to public Firebase RTDB REST API (works even when WebSockets stall)
    try {
      const restVal = await fetchDbRest<TransportData>("transportData/transport", 5000);
      if (restVal && restVal.data) {
        setData(restVal);
        saveCache(restVal);
        setLoading(false);
        return;
      }
    } catch (err) {
      lastError = err;
    }

    // 3. Fallback to Next.js API route (checks Admin DB / REST / DIU upstream backend)
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch("/api/transport", {
        cache: "no-store",
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error || `Transport API error (${res.status})`);
      }
      const apiData = (await res.json()) as TransportData;
      if (apiData && apiData.data) {
        setData(apiData);
        saveCache(apiData);
        setLoading(false);
        return;
      }
      throw new Error("Transport schedule is currently being updated. Please check back shortly.");
    } catch (err: any) {
      console.error(err || lastError);
      if (!hasCached) {
        setError(
          getFriendlyErrorMessage(
            err || lastError,
            "Unable to load transport schedule at this moment."
          )
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "";
    const [hourStr, minuteStr] = timeStr.split(":");
    let hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour.toString().padStart(2, "0")}:${minuteStr} ${ampm}`;
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main id="top" className="transport-page flex-1 w-full pb-16">
        <div className="w">
          <PageHeader />

          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 text-[var(--mut)]">
              <div className="relative w-14 h-14 mb-4">
                <div className="absolute inset-0 rounded-full border-2 border-[var(--bd)]" />
                <div className="absolute inset-0 rounded-full border-2 border-[var(--fg)] border-t-transparent animate-spin" />
                <Bus className="absolute inset-0 m-auto w-5 h-5 text-[var(--fg)]" />
              </div>
              <p className="text-sm font-medium">Loading schedules…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 max-w-md mx-auto text-center">
              <div className="w-12 h-12 rounded-full bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center mb-4">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
              <h2 className="text-lg font-bold mb-1.5 text-[var(--fg)]">Unable to load schedules</h2>
              <p className="text-sm text-[var(--mut)] mb-6">{error}</p>
              <button
                onClick={fetchData}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--pri)] text-[var(--onpri)] rounded-lg text-sm font-medium cursor-pointer transition-opacity hover:opacity-90"
              >
                <RefreshCw className="w-4 h-4" /> Try again
              </button>
            </div>
          ) : data && data.data ? (
            <div className="w-full">
              <LiveBusTracker
                regularRoutes={data.data.regular_road || []}
                shuttleRoutes={data.data.shuttle_road || []}
                fridayRoutes={data.data.friday_road || []}
              />
              <NextBusCountdown
                regularRoutes={data.data.regular_road || []}
                shuttleRoutes={data.data.shuttle_road || []}
                fridayRoutes={data.data.friday_road || []}
                formatTime={formatTime}
              />
              <Tabs defaultValue="regular" className="w-full">
                <TransportTabsList />

                {/* Regular Service */}
                <TabsContent value="regular" className="mt-0 outline-none w-full">
                  {data.data.regular_road && data.data.regular_road.length > 0 ? (
                    <Accordion
                      type="single"
                      collapsible
                      className="tr-gr"
                    >
                      {data.data.regular_road.map((route, i) => (
                        <RouteCard key={route.id} route={route} index={i} formatTime={formatTime} />
                      ))}
                    </Accordion>
                  ) : (
                    <div className="w-full py-14 px-5 text-center text-[var(--mut)] border border-dashed border-[var(--bd)] rounded-[18px]">
                      <Bus className="w-8 h-8 mx-auto mb-2 text-[var(--mut)] opacity-60" />
                      <p className="font-semibold text-sm text-[var(--fg)]">No regular routes available today.</p>
                    </div>
                  )}
                </TabsContent>

                {/* Shuttle Service */}
                <TabsContent value="shuttle" className="mt-0 outline-none w-full">
                  {data.data.shuttle_road && data.data.shuttle_road.length > 0 ? (
                    <Accordion
                      type="single"
                      collapsible
                      className="tr-gr"
                    >
                      {data.data.shuttle_road.map((route, i) => (
                        <RouteCard key={route.id} route={route} index={i} formatTime={formatTime} />
                      ))}
                    </Accordion>
                  ) : (
                    <div className="w-full py-14 px-5 text-center text-[var(--mut)] border border-dashed border-[var(--bd)] rounded-[18px]">
                      <Bus className="w-8 h-8 mx-auto mb-2 text-[var(--mut)] opacity-60" />
                      <p className="font-semibold text-sm text-[var(--fg)]">No shuttle routes available today.</p>
                    </div>
                  )}
                </TabsContent>

                {/* Friday Service */}
                <TabsContent value="friday" className="mt-0 outline-none w-full">
                  {data.data.friday_road && data.data.friday_road.length > 0 ? (
                    <Accordion
                      type="single"
                      collapsible
                      className="tr-gr"
                    >
                      {data.data.friday_road.map((route, i) => (
                        <RouteCard key={route.id} route={route} index={i} formatTime={formatTime} />
                      ))}
                    </Accordion>
                  ) : (
                    <div className="w-full py-14 px-5 text-center text-[var(--mut)] border border-dashed border-[var(--bd)] rounded-[18px]">
                      <Bus className="w-8 h-8 mx-auto mb-2 text-[var(--mut)] opacity-60" />
                      <p className="font-semibold text-sm text-[var(--fg)]">No Friday routes available today.</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          ) : null}
        </div>

        {/* Campus Commuter Guide */}
        <div className="w">
          <div className="tr-gd">
            <GuideCards />
            <KeyGuidelines />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
