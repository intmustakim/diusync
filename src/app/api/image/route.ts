import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

/**
 * Image proxy and domain-masking endpoint:
 * Masks external image hosting URLs (e.g. ImgBB: i.ibb.co, ibb.co)
 * under our own domain (/api/image?url=...) to prevent third-party exposure,
 * bypass client-side adblockers/tracker blockers, and ensure uniform CORS and caching.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get("url");

  if (!targetUrl) {
    return new NextResponse("Image URL parameter is required", { status: 400 });
  }

  // Safety check: ensure target is an authentic http/https URL
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return new NextResponse("Invalid protocol", { status: 400 });
    }
  } catch {
    return new NextResponse("Invalid URL format", { status: 400 });
  }

  try {
    const upstreamRes = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; DIUSyncImageProxy/1.0)",
        Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      },
      next: { revalidate: 86400 * 30 }, // Cache on edge for 30 days
    });

    if (!upstreamRes.ok) {
      // Graceful fallback: 307 redirect to target if upstream stream failed
      return NextResponse.redirect(targetUrl, { status: 307 });
    }

    const contentType = upstreamRes.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await upstreamRes.arrayBuffer();

    return new NextResponse(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    console.warn("Image proxy upstream fetch failed, redirecting to target:", err);
    return NextResponse.redirect(targetUrl, { status: 307 });
  }
}

