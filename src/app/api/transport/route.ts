import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

const TRANSPORT_API_URL = "https://webbackend.daffodilvarsity.edu.bd/api/v2/public/transport";

export async function GET() {
  try {
    let cachedData = null;

    if (adminDb) {
      const dbRef = adminDb.ref("transportData");
      const snapshot = await dbRef.once("value");

      if (snapshot.exists()) {
        const data = snapshot.val();
        if (data && data.transport) {
          cachedData = data.transport;
        }
      }
    }

    if (cachedData) {
      return NextResponse.json(cachedData);
    }

    // Fallback: fetch it directly
    const response = await fetch(TRANSPORT_API_URL, {
      next: { revalidate: 3600 } // Cache for 1 hour at Next.js level if possible
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch transport data: ${response.statusText}`);
    }

    const transportData = await response.json();

    // Cache the data in Firebase
    if (adminDb) {
      const dbRef = adminDb.ref("transportData");
      await dbRef.set({
        transport: transportData,
        lastUpdated: Date.now(),
      }).catch(console.error); // catch silently so it doesn't break response
    }

    return NextResponse.json(transportData);
  } catch (error: any) {
    console.error("Error in transport API:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
