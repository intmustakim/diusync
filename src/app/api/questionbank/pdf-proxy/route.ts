import { NextRequest, NextResponse } from 'next/server';
import { registerPdfFile } from '@/lib/questionbank';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const fileUrl = searchParams.get('url');

    if (!fileUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
    }

    const fileId = registerPdfFile(fileUrl);
    if (!fileId) {
      return NextResponse.json({ error: 'Invalid file url' }, { status: 400 });
    }

    return NextResponse.redirect(
      new URL(`/api/questionbank/file/${fileId}.pdf`, req.url),
      307
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error processing file request' }, { status: 500 });
  }
}
