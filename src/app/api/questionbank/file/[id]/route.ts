import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { resolvePdfFile, processAndWatermarkPdf } from '@/lib/questionbank';
import { sanitizeId, isAllowedProxyUrl, SECURITY_HEADERS } from '@/lib/security';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

// In-memory cache for processed, watermarked PDFs (keyed by sanitized ID)
const pdfBufferCache = new Map<string, { buffer: Uint8Array; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Rate Limiting Protection (Max 120 requests/min per IP)
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`pdf_file_${clientIp}`, { limit: 120, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    // 2. Strict ID Sanitization (alphanumeric and hyphens only, min 1, max 64)
    const cleanId = sanitizeId(id);
    if (!cleanId || cleanId.length < 1 || cleanId.length > 64) {
      return NextResponse.json({ error: 'Invalid file ID format' }, { status: 400 });
    }

    const { 'Content-Security-Policy': _csp, ...safeHeaders } = SECURITY_HEADERS as Record<string, string>;
    const responseHeaders: Record<string, string> = {
      ...safeHeaders,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${cleanId}.pdf"`,
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'Content-Security-Policy': "default-src 'self'; object-src 'self' blob:; frame-ancestors 'self';",
    };

    // 3. Check for 100% 1:1 Master Copy PDF only if explicitly requested (?master=1)
    if (req.nextUrl.searchParams.get('master') === '1') {
      const masterPdfPath = path.join(process.cwd(), 'public', 'scanned_papers', `${cleanId}.pdf`);
      if (fs.existsSync(masterPdfPath)) {
        const masterBuffer = fs.readFileSync(masterPdfPath);
        return new Response(masterBuffer, {
          status: 200,
          headers: {
            ...responseHeaders,
            'Content-Length': String(masterBuffer.length),
            'Accept-Ranges': 'bytes',
          },
        });
      }
    }

    // 4. Check in-memory processed cache (allow ?fresh=1 to force re-processing)
    const cacheKey = `${cleanId}_v15_studio_smooth_standard_archive`;
    if (req.nextUrl.searchParams.get('fresh') === '1') {
      pdfBufferCache.delete(cacheKey);
    }
    const cached = pdfBufferCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return new Response(Buffer.from(cached.buffer), {
        status: 200,
        headers: {
          ...responseHeaders,
          'Content-Length': String(cached.buffer.length),
          'Accept-Ranges': 'bytes',
        },
      });
    }

    // 5. Resolve upstream URL from ?file= param (stateless serverless-safe) or clean ID
    const fileParam = req.nextUrl.searchParams.get('file')?.trim();
    let upstreamUrl: string | null = null;
    if (fileParam && isAllowedProxyUrl(fileParam)) {
      upstreamUrl = fileParam;
    } else {
      upstreamUrl = await resolvePdfFile(cleanId);
    }
    if (!upstreamUrl) {
      return NextResponse.json(
        { error: `PDF file not found for ID: ${cleanId}` },
        { status: 404 }
      );
    }

    // 5. SSRF Whitelist Validation
    if (!isAllowedProxyUrl(upstreamUrl)) {
      console.warn(`[Security] Blocked unauthorized upstream PDF target: ${upstreamUrl}`);
      return NextResponse.json(
        { error: 'Forbidden: Untrusted upstream resource target' },
        { status: 403 }
      );
    }

    // 6. Fetch upstream PDF securely
    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      },
    });

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch PDF from upstream server' },
        { status: upstreamRes.status }
      );
    }

    const rawBuffer = Buffer.from(await upstreamRes.arrayBuffer());

    // Seamlessly clear third-party watermark/credits and apply DIUSync watermark
    let finalBuffer: Uint8Array = rawBuffer;
    try {
      finalBuffer = await processAndWatermarkPdf(rawBuffer);
    } catch (processErr) {
      console.error('Failed to process PDF watermark, serving raw buffer:', processErr);
    }

    // Cache the clean, processed high-resolution PDF buffer
    pdfBufferCache.set(cacheKey, {
      buffer: finalBuffer,
      timestamp: Date.now(),
    });

    return new Response(Buffer.from(finalBuffer), {
      status: 200,
      headers: {
        ...responseHeaders,
        'Content-Length': String(finalBuffer.length),
        'Accept-Ranges': 'bytes',
      },
    });
  } catch (err: any) {
    console.error('Error serving question PDF:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error while processing PDF' },
      { status: 500 }
    );
  }
}
