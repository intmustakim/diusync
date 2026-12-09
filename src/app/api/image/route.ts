import { NextRequest, NextResponse } from "next/server";
import { createFallbackImageResponse } from "@/lib/fallback-image";

export const maxDuration = 30;

const ALLOWED_IMAGE_HOSTS = new Set([
  "ibb.co",
  "i.ibb.co",
  "diusync.com",
  "www.diusync.com",
  "avatars.githubusercontent.com",
  "github.com",
  "lh3.googleusercontent.com",
  "firebasestorage.googleapis.com",
  "webbackend.daffodilvarsity.edu.bd",
  "faculty.daffodilvarsity.edu.bd",
]);

function isAllowedImageHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (ALLOWED_IMAGE_HOSTS.has(host)) return true;
  return host.endsWith(".diusync.com") || host.endsWith(".ibb.co") || host.endsWith(".googleusercontent.com");
}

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
    return createFallbackImageResponse("Image URL Required", "Image URL parameter is required");
  }

  // Safety check: ensure target is an authentic http/https URL
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return createFallbackImageResponse("Invalid Protocol", "Only HTTP and HTTPS image protocols are supported");
    }
  } catch {
    return createFallbackImageResponse("Invalid URL", "The requested image URL format is invalid");
  }

  // Redirect to clean vanity path if target is an ImgBB URL
  const ibbMatch = targetUrl.match(/^https?:\/\/(?:i\.)?ibb\.co(?:\.com)?\/([a-zA-Z0-9_-]+)(?:\/([^/?#]+))?/i);
  if (ibbMatch) {
    const id = ibbMatch[1];
    const filename = ibbMatch[2] || "";
    const extMatch = filename.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
    return NextResponse.redirect(new URL(`/image/${id}.${ext}`, req.url), { status: 307 });
  }

  if (!isAllowedImageHost(parsed.hostname)) {
    return NextResponse.json(
      { error: "Forbidden: Untrusted image origin host." },
      { status: 400 }
    );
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
      return createFallbackImageResponse("Image Unavailable", "Upstream image could not be loaded");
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
    console.warn("Image proxy upstream fetch failed:", err);
    return createFallbackImageResponse("Image Unavailable", "Upstream image could not be loaded");
  }
}

