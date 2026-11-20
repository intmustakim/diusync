import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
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
      return new NextResponse("Image not found", { status: 404 });
    }

    const item = await res.json();
    if (!item || !item.data) {
      return new NextResponse("Image not found", { status: 404 });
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
    return new NextResponse("Internal server error", { status: 500 });
  }
}
