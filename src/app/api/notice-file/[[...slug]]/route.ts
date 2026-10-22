import { NextRequest, NextResponse } from "next/server";
import { isAllowedProxyUrl, SECURITY_HEADERS } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 30;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug?: string[] }> }
) {
  // 1. Rate Limiting Protection (Max 120 requests/min per IP)
  const clientIp = getClientIp(req);
  const rateCheck = checkRateLimit(`notice_file_${clientIp}`, { limit: 120, windowMs: 60 * 1000 });
  if (!rateCheck.allowed) {
    return new NextResponse("Too many requests. Please slow down.", {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }

  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);

  let targetUrl = "";
  let suggestedFilename = "";

  if (slug && slug.length > 0) {
    const filename = slug.join("/");
    targetUrl = `https://webbackend.daffodilvarsity.edu.bd/noticeFile/${filename}`;
    suggestedFilename = filename;
  } else if (searchParams.get("file")) {
    const filename = searchParams.get("file")!;
    targetUrl = `https://webbackend.daffodilvarsity.edu.bd/noticeFile/${filename}`;
    suggestedFilename = filename;
  } else if (searchParams.get("url")) {
    targetUrl = searchParams.get("url")!;
    suggestedFilename = targetUrl.split("/").pop() || "notice-document.pdf";
  }

  if (!targetUrl) {
    return new NextResponse("Notice file target could not be resolved.", { status: 400 });
  }

  // 2. Strict SSRF Protection
  if (!isAllowedProxyUrl(targetUrl)) {
    console.warn(`[Security] Blocked unauthorized notice target URL: ${targetUrl}`);
    return new NextResponse("Forbidden: Untrusted URL origin target.", { status: 403 });
  }

  // If a clean title was provided, use that for filename while preserving extension
  const customTitle = searchParams.get("title");
  if (customTitle) {
    const extMatch = suggestedFilename.match(/\.[a-zA-Z0-9]+$/);
    const ext = extMatch ? extMatch[0] : ".pdf";
    const cleanTitle = customTitle.replace(/[/\\?%*:|"<>]/g, "_").trim();
    suggestedFilename = cleanTitle.toLowerCase().endsWith(ext.toLowerCase())
      ? cleanTitle
      : `${cleanTitle}${ext}`;
  }

  try {
    const upstreamRes = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "*/*",
      },
    });

    if (!upstreamRes.ok) {
      // Safe fallback: redirect directly to original URL so the user ALWAYS gets their file
      console.warn(`Upstream notice fetch returned ${upstreamRes.status} for ${targetUrl}, redirecting`);
      return NextResponse.redirect(targetUrl, 307);
    }

    const contentType =
      upstreamRes.headers.get("content-type") || "application/octet-stream";
    const arrayBuffer = await upstreamRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("Content-Length", String(buffer.length));
    headers.set(
      "Content-Disposition",
      `attachment; filename="${encodeURIComponent(suggestedFilename)}"; filename*=UTF-8''${encodeURIComponent(suggestedFilename)}`
    );
    headers.set(
      "Cache-Control",
      "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800"
    );
    for (const [key, val] of Object.entries(SECURITY_HEADERS)) {
      headers.set(key, val);
    }

    return new NextResponse(buffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Notice file proxy error:", error);
    // Bulletproof fallback: If anything fails, redirect directly to original URL
    return NextResponse.redirect(targetUrl, 307);
  }
}
