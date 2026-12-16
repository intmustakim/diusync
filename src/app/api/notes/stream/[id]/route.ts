import { NextRequest, NextResponse } from 'next/server';
import { getRawNoteById, verifyViewToken, incrementDownloads } from '@/lib/notes';
import { getCachedOrProcessNotePdf } from '@/lib/note-pdf';
import { getDriveFileStream, prewarmDriveFile } from '@/lib/drive';
import { Readable } from 'stream';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params;
    if (!rawId) {
      return NextResponse.json({ error: 'Missing note ID' }, { status: 400 });
    }

    // Support both /api/notes/stream/[id] and /api/notes/stream/[id].pdf
    const id = rawId.replace(/\.[a-zA-Z0-9]+$/, '');

    const note = await getRawNoteById(id);
    if (!note || !note.driveFileId) {
      return NextResponse.json({ error: 'Note or file not found' }, { status: 404 });
    }

    // 0. Prewarm optimization: Pre-cache Drive file in RAM before user clicks
    const isPrewarm =
      req.nextUrl.searchParams.get('prewarm') === '1' ||
      req.headers.get('x-prewarm') === '1';
    if (isPrewarm) {
      if (note.driveFileId) {
        prewarmDriveFile(note.driveFileId).catch(() => {});
      }
      return NextResponse.json({ success: true, prewarmed: true });
    }

    // 1. Password Verification Check
    if (note.isPasswordProtected && note.passwordHash) {
      const url = new URL(req.url);
      const token = url.searchParams.get('token') || req.headers.get('x-view-token') || '';

      if (!token || !verifyViewToken(id, token)) {
        return NextResponse.json(
          { error: 'Password authentication required to view this file.' },
          { status: 403 }
        );
      }
    }

    const isDownloadRequest = req.nextUrl.searchParams.get('download') === '1';

    // 2. Enforce Admin Download Restriction
    if (isDownloadRequest && !note.allowDownload) {
      return NextResponse.json(
        { error: 'Direct download for this file has been restricted by the administrator.' },
        { status: 403 }
      );
    }

    // Check ETag caching
    const etag = `W/"${note.id}-v4-${note.fileSize || 0}"`;
    const ifNoneMatch = req.headers.get('if-none-match');
    if (ifNoneMatch && ifNoneMatch === etag && !isDownloadRequest) {
      return new Response(null, {
        status: 304,
        headers: {
          'ETag': etag,
          'Cache-Control': 'private, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }

    const isRawRequested = req.nextUrl.searchParams.get('raw') === '1';
    const isPdf = note.fileType === 'pdf' || (note.mimeType && note.mimeType.includes('pdf')) || (note.fileName && note.fileName.toLowerCase().endsWith('.pdf'));

    const safeName = encodeURIComponent(note.fileName || 'note.pdf');
    const dispositionType = (isDownloadRequest && note.allowDownload) ? 'attachment' : 'inline';

    // Vector Watermarking for Study Notes (preserves 100% original text without upscaling/rasterization)
    if (isPdf && !isRawRequested) {
      const fetchRawBuffer = async (): Promise<Buffer> => {
        const driveData = await getDriveFileStream(note.driveFileId);
        const chunks: Buffer[] = [];
        for await (const chunk of driveData.stream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
      };

      const processedBuffer = await getCachedOrProcessNotePdf(id, fetchRawBuffer, {
        title: note.title,
        courseCode: note.courseCode,
      });

      if (isDownloadRequest && note.allowDownload) {
        incrementDownloads(id).catch(console.error);
      }

      const headers = new Headers();
      headers.set('Content-Type', 'application/pdf');
      headers.set('Content-Disposition', `${dispositionType}; filename="${safeName}"; filename*=UTF-8''${safeName}`);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('X-Frame-Options', 'SAMEORIGIN');
      headers.set('Content-Security-Policy', "frame-ancestors 'self'");
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Content-Length', String(processedBuffer.length));
      headers.set('ETag', etag);
      headers.set('Cache-Control', 'private, max-age=86400, stale-while-revalidate=604800');

      return new Response(new Uint8Array(processedBuffer), {
        status: 200,
        headers,
      });
    }

    // Fallback: Progressive Stream from Google Drive (e.g. for docx or raw stream)
    const rangeHeader = req.headers.get('range');
    const driveStreamData = await getDriveFileStream(note.driveFileId, rangeHeader);

    // Track download count if downloaded as attachment
    if (isDownloadRequest && note.allowDownload) {
      incrementDownloads(id).catch(console.error);
    }

    const headers = new Headers();
    const contentType =
      driveStreamData.mimeType ||
      note.mimeType ||
      (note.fileType === 'pdf' ? 'application/pdf' : 'application/octet-stream');
    headers.set('Content-Type', contentType);
    headers.set('Content-Disposition', `${dispositionType}; filename="${safeName}"; filename*=UTF-8''${safeName}`);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('X-Frame-Options', 'SAMEORIGIN');
    headers.set('Content-Security-Policy', "frame-ancestors 'self'");
    headers.set('Accept-Ranges', 'bytes');
    headers.set('ETag', etag);
    headers.set('Cache-Control', 'private, max-age=86400, stale-while-revalidate=604800');

    if (driveStreamData.contentRange) {
      headers.set('Content-Range', driveStreamData.contentRange);
    }

    if (driveStreamData.size) {
      headers.set('Content-Length', String(driveStreamData.size));
    }

    // Convert Node.js Readable to Web ReadableStream
    const webStream = Readable.toWeb(driveStreamData.stream) as ReadableStream;

    return new Response(webStream, {
      status: driveStreamData.status || 200,
      headers,
    });
  } catch (err: any) {
    console.error('Error streaming file from Google Drive:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to stream document' },
      { status: 500 }
    );
  }
}
