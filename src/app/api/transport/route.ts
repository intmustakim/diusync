import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

const TRANSPORT_API_URL = "https://webbackend.daffodilvarsity.edu.bd/api/v2/public/transport";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function GET() {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: "Firebase admin not initialized" }, { status: 500 });
    }

    const dbRef = adminDb.ref("transportData");
    const snapshot = await dbRef.once("value");

    if (snapshot.exists()) {
      const data = snapshot.val();
      if (data && data.transport) {
        return NextResponse.json(data.transport);
      }
    }

    // Fallback: If absolutely no data exists in Firebase, fetch it once
    const response = await fetch(TRANSPORT_API_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch transport data: ${response.statusText}`);
    }

    const transportData = await response.json();

    // Cache the data in Firebase
    await dbRef.set({
      transport: transportData,
      lastUpdated: Date.now(),
    });

    return NextResponse.json(transportData);
  } catch (error: any) {
    console.error("Error in transport API:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
