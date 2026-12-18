import { NextResponse } from "next/server";
import { rtdbGet, rtdbPut } from "@/lib/server-admin";

export const dynamic = "force-dynamic";

const TRANSPORT_API_URL = "https://webbackend.daffodilvarsity.edu.bd/api/v2/public/transport";
const FIREBASE_DB_URL =
  (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com").replace(/\/+$/, "");

async function fetchWithTimeout(url: string, options: RequestInit, ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  try {
    // 1. Try server-admin REST/Admin cache first
    try {
      const val = await rtdbGet("transportData/transport");
      if (val && typeof val === "object") {
        return NextResponse.json(val, {
          headers: { "Cache-Control": "no-store" },
        });
      }
    } catch (adminErr) {
      console.warn("Transport server-admin read failed, trying public RTDB:", adminErr);
    }

    // 2. Try public Firebase RTDB REST endpoint
    try {
      const rtdbRes = await fetchWithTimeout(
        `${FIREBASE_DB_URL}/transportData/transport.json`,
        { cache: "no-store" },
        5000
      );
      if (rtdbRes.ok) {
        const rtdbData = await rtdbRes.json();
        if (rtdbData && typeof rtdbData === "object") {
          return NextResponse.json(rtdbData, {
            headers: { "Cache-Control": "no-store" },
          });
        }
      }
    } catch (rtdbErr) {
      console.warn("Transport public RTDB REST read failed, trying DIU API:", rtdbErr);
    }

    // 3. Fallback: fetch upstream DIU transport API directly
    const response = await fetchWithTimeout(
      TRANSPORT_API_URL,
      { cache: "no-store" },
      8000
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch transport data: ${response.status} ${response.statusText}`);
    }

    const transportData = await response.json();

    // Cache in Firebase in background
    if (transportData) {
      rtdbPut("transportData", {
        transport: transportData,
        lastUpdated: Date.now(),
      }).catch((err) => console.error("Failed to cache transport data:", err));
    }

    return NextResponse.json(transportData, {
      headers: { "Cache-Control": "public, s-maxage=180, stale-while-revalidate=600" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to fetch transport schedule";
    console.error("Error in /api/transport:", message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
