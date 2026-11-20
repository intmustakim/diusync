import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const maxDuration = 30;

const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return new NextResponse("Image ID is required", { status: 400 });
  }

  // Sanitize id: only allow alphanumeric, underscores, hyphens
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanId) {
    return new NextResponse("Invalid Image ID", { status: 400 });
  }

  try {
    let item: { data?: string; contentType?: string } | null = null;

    // 1. Try Firebase Admin SDK if active
    if (adminDb) {
      try {
        const snap = await adminDb.ref(`community/images/${cleanId}`).once("value");
        if (snap.exists()) {
          item = snap.val();
        }
      } catch (adminErr) {
        console.warn("adminDb fetch failed, falling back to REST:", adminErr);
      }
    }

    // 2. Universal REST API fallback (works 100% on Vercel without service account credentials)
    if (!item) {
      const dbBase = (
        process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
        process.env.FIREBASE_DATABASE_URL ||
        DEFAULT_DB_URL
      ).replace(/\/$/, "");

      const restUrl = `${dbBase}/community/images/${cleanId}.json`;
      const res = await fetch(restUrl, {
        headers: {
          Accept: "application/json",
        },
        next: { revalidate: 86400 * 30 }, // Cache on edge for 30 days
      });

      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object" && data.data) {
          item = data;
        }
      }
    }

    if (!item || !item.data) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const contentType = item.contentType || "image/jpeg";
    const buffer = Buffer.from(item.data, "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "Content-Length": buffer.length.toString(),
      },
    });
  } catch (err: any) {
    console.error("Community image fetch error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
