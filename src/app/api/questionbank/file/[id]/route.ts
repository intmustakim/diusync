import { NextRequest, NextResponse } from 'next/server';
import { resolvePdfFile, processAndWatermarkPdf } from '@/lib/questionbank';

export const runtime = 'nodejs';

// In-memory cache for processed, watermarked PDFs
const pdfBufferCache = new Map<string, { buffer: Uint8Array; timestamp: number }>();
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
    }

    const cleanId = id.replace(/\.pdf$/i, '').trim().toLowerCase();

    // Check in-memory processed cache
    const cached = pdfBufferCache.get(cleanId);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return new Response(Buffer.from(cached.buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${cleanId}.pdf"`,
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
          'Access-Control-Allow-Origin': '*',
          'X-Frame-Options': 'SAMEORIGIN',
          'Content-Security-Policy': "frame-ancestors 'self'",
        },
      });
    }

    // Resolve upstream URL from clean ID
    const upstreamUrl = await resolvePdfFile(cleanId);
    if (!upstreamUrl) {
      return NextResponse.json(
        { error: `PDF file not found for ID: ${cleanId}` },
        { status: 404 }
      );
    }

    // Fetch upstream PDF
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

    // Process: Strip all ourdiu watermarks & render DIUSync.com/QuestionBank watermark
    const processedBytes = await processAndWatermarkPdf(rawBuffer);

    // Save to cache
    pdfBufferCache.set(cleanId, {
      buffer: processedBytes,
      timestamp: Date.now(),
    });

    return new Response(Buffer.from(processedBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${cleanId}.pdf"`,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Access-Control-Allow-Origin': '*',
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': "frame-ancestors 'self'",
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
