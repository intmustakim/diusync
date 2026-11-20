import { NextRequest, NextResponse } from "next/server";
import { createFallbackImageResponse } from "@/lib/fallback-image";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return createFallbackImageResponse("Image ID Required", "No image identifier was provided");
  }

  // Sanitize id: only allow alphanumeric, underscores, hyphens
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanId) {
    return createFallbackImageResponse("Invalid Image ID", "The provided image ID contains unsupported characters");
  }

  try {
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
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return createFallbackImageResponse("Image Not Found", "The requested community image was not found or has expired");
    }

    const item = await res.json();
    if (!item || !item.data) {
      return createFallbackImageResponse("Image Not Found", "The requested community image was not found or has expired");
    }

    const contentType = item.contentType || "image/jpeg";
    const buffer = Buffer.from(item.data, "base64");

    return new Response(buffer, {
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
    return createFallbackImageResponse("Image Unavailable", "Unable to load the requested image at this time");
  }
}
