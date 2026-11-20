import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const maxDuration = 30;

const DEFAULT_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";

const MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
};

/**
 * Clean vanity image endpoint:
 * Routes clean paths like `/image/b5gsGs1Q.jpg` to:
 * 1. Upstream ImgBB CDN (https://i.ibb.co/{id}/img.{ext})
 * 2. Firebase RTDB community images (community/images/{id})
 * 3. Custom mapped images (imageMap/{id})
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;

  if (!file) {
    return new NextResponse("Image identifier is required", { status: 400 });
  }

  // Parse filename: e.g. "b5gsGs1Q.jpg" -> id: "b5gsGs1Q", ext: "jpg"
  const match = file.match(/^([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9]+))?$/);
  if (!match) {
    return new NextResponse("Invalid image file format", { status: 400 });
  }

  const [, id, rawExt] = match;
  const ext = (rawExt || "jpg").toLowerCase();
  const contentType = MIME_MAP[ext] || "image/jpeg";

  // 1. Try resolving via ImgBB CDN
  // ImgBB IDs are alphanumeric strings (typically 6-12 chars, e.g. b5gsGs1Q, s442WS9, tTdHtn6v)
  if (id.length <= 16 && !id.startsWith("community_")) {
    const upstreamCandidates = [
      `https://i.ibb.co/${id}/image.${ext}`,
      `https://i.ibb.co.com/${id}/image.${ext}`,
    ];

    for (const upstreamUrl of upstreamCandidates) {
      try {
        const upstreamRes = await fetch(upstreamUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; DIUSyncImageCDN/1.0)",
            Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          },
          next: { revalidate: 86400 * 30 }, // Cache on edge for 30 days
        });

        if (upstreamRes.ok) {
          const arrayBuffer = await upstreamRes.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const finalMime = upstreamRes.headers.get("content-type") || contentType;

          return new NextResponse(buffer, {
            status: 200,
            headers: {
              "Content-Type": finalMime,
              "Cache-Control": "public, max-age=31536000, immutable",
              "Access-Control-Allow-Origin": "*",
              "Content-Length": buffer.length.toString(),
            },
          });
        }
      } catch (e) {
        // Continue to fallback
      }
    }
  }

  // 2. Try resolving via Firebase Community Images (for direct uploads)
  try {
    let item: { data?: string; contentType?: string } | null = null;

    if (adminDb) {
      try {
        const snap = await adminDb.ref(`community/images/${id}`).once("value");
        if (snap.exists()) {
          item = snap.val();
        }
      } catch {}
    }

    if (!item) {
      const dbBase = (
        process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
        process.env.FIREBASE_DATABASE_URL ||
        DEFAULT_DB_URL
      ).replace(/\/$/, "");

      const restRes = await fetch(`${dbBase}/community/images/${id}.json`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 86400 * 30 },
      });

      if (restRes.ok) {
        const data = await restRes.json();
        if (data && typeof data === "object" && data.data) {
          item = data;
        }
      }
    }

    if (item && item.data) {
      const buffer = Buffer.from(item.data, "base64");
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": item.contentType || contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
          "Access-Control-Allow-Origin": "*",
          "Content-Length": buffer.length.toString(),
        },
      });
    }
  } catch {}

  // 3. Try resolving via Firebase Image Mapping (imageMap/{id})
  try {
    const dbBase = (
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
      process.env.FIREBASE_DATABASE_URL ||
      DEFAULT_DB_URL
    ).replace(/\/$/, "");

    const mapRes = await fetch(`${dbBase}/imageMap/${id}.json`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 * 30 },
    });

    if (mapRes.ok) {
      const mapping = await mapRes.json();
      const targetUrl = typeof mapping === "string" ? mapping : mapping?.targetUrl;
      if (targetUrl && typeof targetUrl === "string") {
        const fetchTarget = await fetch(targetUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; DIUSyncImageCDN/1.0)",
          },
          next: { revalidate: 86400 * 30 },
        });

        if (fetchTarget.ok) {
          const arrayBuffer = await fetchTarget.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          return new NextResponse(buffer, {
            status: 200,
            headers: {
              "Content-Type": fetchTarget.headers.get("content-type") || contentType,
              "Cache-Control": "public, max-age=31536000, immutable",
              "Access-Control-Allow-Origin": "*",
              "Content-Length": buffer.length.toString(),
            },
          });
        }
      }
    }
  } catch {}

  return new NextResponse("Image not found", { status: 404 });
}

