import { NextRequest, NextResponse } from 'next/server';
import { registerPdfFile } from '@/lib/questionbank';
import { isAllowedProxyUrl } from '@/lib/security';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    // 1. Rate Limiting Protection (Max 60 requests/min per IP)
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`pdf_proxy_${clientIp}`, { limit: 60, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please slow down.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    const { searchParams } = new URL(req.url);
    const fileUrl = searchParams.get('url');

    if (!fileUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
    }

    // 2. SSRF Whitelist Validation
    if (!isAllowedProxyUrl(fileUrl)) {
      console.warn(`[Security] Blocked unauthorized PDF proxy target: ${fileUrl}`);
      return NextResponse.json(
        { error: 'Forbidden: Untrusted URL origin target' },
        { status: 403 }
      );
    }

    const fileId = registerPdfFile(fileUrl);
    if (!fileId) {
      return NextResponse.json({ error: 'Invalid file url' }, { status: 400 });
    }

    return NextResponse.redirect(
      new URL(`/api/questionbank/file/${fileId}.pdf?file=${encodeURIComponent(fileUrl)}`, req.url),
      307
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error processing file request' }, { status: 500 });
  }
}
