import { NextRequest, NextResponse } from "next/server";
import { resolveCleanPdfFile, processAndWatermarkPdf } from "@/lib/questionbank";
import { sanitizeId, isAllowedProxyUrl, SECURITY_HEADERS } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const pdfBufferCache = new Map<string, { buffer: Uint8Array; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ dept: string; file: string }> }
) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`qb_clean_pdf_${clientIp}`, {
      limit: 120,
      windowMs: 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const { file } = await params;
    const cleanCode = sanitizeId(file);
    if (!cleanCode || cleanCode.length < 4 || cleanCode.length > 64) {
      return NextResponse.json({ error: "Invalid file code" }, { status: 400 });
    }

    const responseHeaders: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${cleanCode}.pdf"`,
      "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
      "Access-Control-Allow-Origin": "*",
      ...SECURITY_HEADERS,
    };

    const cacheKey = `${cleanCode}_v18_studio_pixel_wm`;
    if (req.nextUrl.searchParams.get("fresh") === "1") {
      pdfBufferCache.delete(cacheKey);
    }
    const cached = pdfBufferCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return new Response(Buffer.from(cached.buffer), {
        status: 200,
        headers: {
          ...responseHeaders,
          "Content-Length": String(cached.buffer.length),
          "Accept-Ranges": "bytes",
        },
      });
    }

    const upstreamUrl = await resolveCleanPdfFile(cleanCode);
    if (!upstreamUrl) {
      return NextResponse.json(
        { error: `PDF file not found for code: ${cleanCode}` },
        { status: 404 }
      );
    }

    if (!isAllowedProxyUrl(upstreamUrl)) {
      return NextResponse.json(
        { error: "Forbidden: Untrusted upstream resource target" },
        { status: 403 }
      );
    }

    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)",
      },
    });

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { error: "Failed to fetch PDF from upstream server" },
        { status: upstreamRes.status }
      );
    }

    const rawBytes = new Uint8Array(await upstreamRes.arrayBuffer());
    const processedBytes = await processAndWatermarkPdf(rawBytes);

    pdfBufferCache.set(cacheKey, {
      buffer: processedBytes,
      timestamp: Date.now(),
    });

    return new Response(Buffer.from(processedBytes), {
      status: 200,
      headers: {
        ...responseHeaders,
        "Content-Length": String(processedBytes.length),
        "Accept-Ranges": "bytes",
      },
    });
  } catch (err: any) {
    console.error("Error serving clean question bank PDF:", err);
    return NextResponse.json(
      { error: err.message || "Error serving PDF file" },
      { status: 500 }
    );
  }
}
