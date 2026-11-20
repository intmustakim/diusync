import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

const TRANSPORT_API_URL = "https://webbackend.daffodilvarsity.edu.bd/api/v2/public/transport";
const FIREBASE_DB_URL =
  (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com").replace(/\/+$/, "");

async function fetchWithTimeout(url: string, options: RequestInit & { next?: { revalidate?: number } }, ms: number) {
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
    // 1. Try Firebase Admin SDK cache first (isolated try/catch so Admin errors don't abort fallbacks)
    if (adminDb) {
      try {
        const snapshot = await Promise.race([
          adminDb.ref("transportData/transport").once("value"),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Transport Admin DB read timed out")), 6000)
          ),
        ]);
        if (snapshot.exists()) {
          const val = snapshot.val();
          if (val && typeof val === "object") {
            return NextResponse.json(val, {
              headers: { "Cache-Control": "no-store" },
            });
          }
        }
      } catch (adminErr) {
        console.warn("Transport Admin DB read failed, trying fallbacks:", adminErr);
      }
    }

    // 2. Try public Firebase RTDB REST endpoint (works even if Admin SDK env vars are absent)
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
      { next: { revalidate: 3600 } },
      8000
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch transport data: ${response.status} ${response.statusText}`);
    }

    const transportData = await response.json();

    // Cache the data in Firebase if Admin SDK is available
    if (adminDb && transportData) {
      adminDb
        .ref("transportData")
        .set({
          transport: transportData,
          lastUpdated: Date.now(),
        })
        .catch((err) => console.error("Failed to cache transport data:", err));
    }

    return NextResponse.json(transportData, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error: any) {
    console.error("Error in transport API:", error);
    return NextResponse.json(
      { error: error?.message || "Unable to fetch transport schedule" },
      { status: 500 }
    );
  }
}
