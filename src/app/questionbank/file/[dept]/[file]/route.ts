import { NextRequest, NextResponse } from "next/server";
import {
  resolveCleanPdfEntry,
  processAndWatermarkPdf,
  processImagesToWatermarkedPdf,
} from "@/lib/questionbank";
import { sanitizeId, isAllowedProxyUrl, SECURITY_HEADERS } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const pdfBufferCache = new Map<string, { buffer: Uint8Array; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000;

function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 // F
  );
}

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

    const { dept, file } = await params;
    const cleanCode = sanitizeId(file);
    if (!cleanCode || cleanCode.length < 4 || cleanCode.length > 64) {
      return NextResponse.json({ error: "Invalid file code" }, { status: 400 });
    }

    const isFresh = req.nextUrl.searchParams.get("fresh") === "1";
    const responseHeaders: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${cleanCode}.pdf"`,
      "Cache-Control": isFresh
        ? "no-cache, no-store, must-revalidate"
        : "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "index, follow",
      Link: `<https://www.diusync.com/questionbank/file/${encodeURIComponent(dept)}/${encodeURIComponent(file)}>; rel="canonical"`,
      ...SECURITY_HEADERS,
    };

    const cacheKey = `${cleanCode}_v20_studio_upscaled_wm`;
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

    const entry = await resolveCleanPdfEntry(cleanCode, dept);
    if (!entry) {
      return NextResponse.json(
        { error: `PDF file not found for code: ${cleanCode}` },
        { status: 404 }
      );
    }

    let processedBytes: Uint8Array;

    if (entry.urls && entry.urls.length > 0) {
      for (const u of entry.urls) {
        if (!isAllowedProxyUrl(u)) {
          return NextResponse.json(
            { error: "Forbidden: Untrusted upstream resource target" },
            { status: 403 }
          );
        }
      }
      const buffers = await Promise.all(
        entry.urls.map(async (u) => {
          const res = await fetch(u, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)",
            },
          });
          if (!res.ok) throw new Error(`Upstream image returned ${res.status}`);
          return Buffer.from(await res.arrayBuffer());
        })
      );
      processedBytes = await processImagesToWatermarkedPdf(buffers);
    } else if (entry.url) {
      if (!isAllowedProxyUrl(entry.url)) {
        return NextResponse.json(
          { error: "Forbidden: Untrusted upstream resource target" },
          { status: 403 }
        );
      }
      const upstreamRes = await fetch(entry.url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)",
        },
      });

      if (!upstreamRes.ok) {
        return NextResponse.json(
          { error: "Failed to fetch file from upstream server" },
          { status: upstreamRes.status }
        );
      }

      const rawBytes = new Uint8Array(await upstreamRes.arrayBuffer());
      if (isPdfBytes(rawBytes)) {
        processedBytes = await processAndWatermarkPdf(rawBytes);
      } else {
        processedBytes = await processImagesToWatermarkedPdf([Buffer.from(rawBytes)]);
      }
    } else {
      return NextResponse.json({ error: "No upstream file URL" }, { status: 404 });
    }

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
