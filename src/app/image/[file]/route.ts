import { NextRequest, NextResponse } from "next/server";
import { createFallbackImageResponse } from "@/lib/fallback-image";

export const dynamic = "force-dynamic";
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
 * 1. Upstream ImgBB CDN (https://i.ibb.co/{id}/image.{ext})
 * 2. Firebase RTDB community images (community/images/{id})
 * 3. Graceful fallback: high-contrast vector SVG placeholder (never raw text)
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ file: string }> }
) {
  let file = "";
  try {
    const resolved = await params;
    file = resolved?.file || "";
  } catch {}

  if (!file) {
    return createFallbackImageResponse("Image Not Found", "No image filename provided");
  }

  // Parse filename: e.g. "b5gsGs1Q.jpg" -> id: "b5gsGs1Q", ext: "jpg"
  const match = file.match(/^([a-zA-Z0-9_-]+)(?:\.([a-zA-Z0-9]+))?$/);
  if (!match) {
    return createFallbackImageResponse("Invalid Format", "Image identifier contains unsupported characters");
  }

  const [, id, rawExt] = match;
  const ext = (rawExt || "jpg").toLowerCase();
  const contentType = MIME_MAP[ext] || "image/jpeg";

  // 1. ImgBB CDN Resolution
  // ImgBB directory IDs are alphanumeric strings (typically 6-12 chars, e.g. b5gsGs1Q, s442WS9, tTdHtn6v)
  if (id.length <= 16 && !id.startsWith("community_")) {
    const upstreamUrl = `https://i.ibb.co/${id}/image.${ext}`;
    let is404 = false;

    try {
      const upstreamRes = await fetch(upstreamUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (upstreamRes.ok) {
        const arrayBuffer = await upstreamRes.arrayBuffer();
        const finalMime = upstreamRes.headers.get("content-type") || contentType;

        return new Response(arrayBuffer, {
          status: 200,
          headers: {
            "Content-Type": finalMime,
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      if (upstreamRes.status === 404) {
        is404 = true;
      }
    } catch (e) {
      console.warn("Direct image stream failed, falling back to 307 redirect:", e);
    }

    // If it was a network glitch and not a confirmed 404, try redirecting directly
    if (!is404) {
      return NextResponse.redirect(upstreamUrl, { status: 307 });
    }
  }

  // 2. Firebase Community Images via public REST API
  try {
    const dbBase = (
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
      process.env.FIREBASE_DATABASE_URL ||
      DEFAULT_DB_URL
    ).replace(/\/$/, "");

    const restRes = await fetch(`${dbBase}/community/images/${id}.json`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });

    if (restRes.ok) {
      const item = await restRes.json();
      if (item && typeof item === "object" && item.data) {
        const buffer = Buffer.from(item.data, "base64");
        return new Response(buffer, {
          status: 200,
          headers: {
            "Content-Type": item.contentType || contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }
  } catch (fbErr) {
    console.warn("Firebase image fetch error:", fbErr);
  }

  // 3. Beautiful vector SVG fallback (never raw text or 404 error screen)
  return createFallbackImageResponse("Image Not Found", "The requested image is unavailable or has expired");
}
