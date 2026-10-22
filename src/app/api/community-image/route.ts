import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return new NextResponse("Image ID is required", { status: 400 });
  }

  if (!adminDb) {
    return new NextResponse("Database connection not ready", { status: 503 });
  }

  try {
    const snap = await adminDb.ref(`community/images/${id}`).once("value");
    if (!snap.exists()) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const item = snap.val();
    const contentType = item.contentType || "image/jpeg";
    const buffer = Buffer.from(item.data, "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err: any) {
    console.error("Community image fetch error:", err);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
