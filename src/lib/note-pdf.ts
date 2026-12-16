import fs from 'fs';
import os from 'os';
import path from 'path';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';

// --------------------------------------------------------------------------
// VECTOR WATERMARKING FOR HAND NOTE PDFs (PRESERVES 100% ORIGINAL TEXT)
// --------------------------------------------------------------------------
const noteBufferCache = new Map<string, { buffer: Buffer; timestamp: number }>();
const NOTE_CACHE_TTL = 30 * 60 * 1000; // 30 minutes in RAM

export async function processAndWatermarkNotePdf(
  rawBytes: Uint8Array | Buffer,
  options: { title?: string; courseCode?: string; noteId?: string } = {}
): Promise<Uint8Array> {
  const { courseCode = '' } = options;

  try {
    const doc = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
    const helvetica = await doc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const totalPages = pages.length;

    for (let i = 0; i < totalPages; i++) {
      const page = pages[i];
      const box = page.getCropBox() || page.getMediaBox();
      const bx = box.x || 0;
      const by = box.y || 0;
      const width = box.width;
      const height = box.height;

      // 1. Top white header strip + divider
      page.drawRectangle({
        x: bx,
        y: by + height - 26,
        width,
        height: 26,
        color: rgb(1, 1, 1),
      });
      page.drawLine({
        start: { x: bx, y: by + height - 26 },
        end: { x: bx + width, y: by + height - 26 },
        thickness: 0.75,
        color: rgb(0.886, 0.91, 0.941),
      });

      // Blue DIUSYNC badge
      page.drawRectangle({
        x: bx + 14,
        y: by + height - 20,
        width: 48,
        height: 13,
        color: rgb(0.145, 0.388, 0.922),
      });
      const diusyncW = helveticaBold.widthOfTextAtSize('DIUSYNC', 7.5);
      page.drawText('DIUSYNC', {
        x: bx + 38 - diusyncW / 2,
        y: by + height - 16,
        size: 7.5,
        font: helveticaBold,
        color: rgb(1, 1, 1),
      });

      const headerTitle = courseCode
        ? `${courseCode} · Official Hand Note Archive`
        : 'Official Hand Note Archive';
      page.drawText(headerTitle, {
        x: bx + 68,
        y: by + height - 16,
        size: 7.5,
        font: helveticaBold,
        color: rgb(0.2, 0.255, 0.333),
      });

      const rightLabel = 'Daffodil International University · Verified Hand Note';
      const rightW = helvetica.widthOfTextAtSize(rightLabel, 7);
      page.drawText(rightLabel, {
        x: bx + Math.max(200, width - 14 - rightW),
        y: by + height - 16,
        size: 7,
        font: helvetica,
        color: rgb(0.58, 0.639, 0.722),
      });

      // 2. Bottom white trace bar
      page.drawRectangle({
        x: bx,
        y: by,
        width,
        height: 18,
        color: rgb(1, 1, 1),
        opacity: 0.92,
      });
      page.drawLine({
        start: { x: bx, y: by + 18 },
        end: { x: bx + width, y: by + 18 },
        thickness: 0.5,
        color: rgb(0.886, 0.91, 0.941),
      });
      page.drawText(
        `diusync.com · Verified Academic Repository · Page ${i + 1} of ${totalPages}`,
        {
          x: bx + 14,
          y: by + 6,
          size: 6,
          font: helvetica,
          color: rgb(0.392, 0.455, 0.545),
        }
      );
      const botRight = 'Certified Clean Archival Copy · Protected';
      const botRightW = helvetica.widthOfTextAtSize(botRight, 6);
      page.drawText(botRight, {
        x: bx + Math.max(200, width - 14 - botRightW),
        y: by + 6,
        size: 6,
        font: helvetica,
        color: rgb(0.58, 0.639, 0.722),
      });

      // 3. Triple Diagonal Watermark (non-destructive, preserves crisp original vector text)
      const wmText = 'DIUSYNC.COM · VERIFIED HAND NOTE';
      const wmSize = Math.max(16, Math.min(22, width * 0.035));
      const wmW = helveticaBold.widthOfTextAtSize(wmText, wmSize);
      const rad = (-25 * Math.PI) / 180;
      for (const yRatio of [0.26, 0.52, 0.76]) {
        page.drawText(wmText, {
          x: bx + width * 0.5 - (wmW * 0.5) * Math.cos(rad),
          y: by + height * yRatio - (wmW * 0.5) * Math.sin(rad),
          size: wmSize,
          font: helveticaBold,
          color: rgb(0.145, 0.388, 0.922),
          opacity: 0.14,
          rotate: degrees(-25),
        });
      }
    }

    return await doc.save();
  } catch (err) {
    console.error('Error applying vector watermark to handnote PDF:', err);
    return rawBytes;
  }
}

/**
 * Retrieves the cached watermarked note PDF from tmp disk/memory or processes it on-demand.
 */
export async function getCachedOrProcessNotePdf(
  noteId: string,
  fetchRawBytes: () => Promise<Buffer>,
  meta: { title?: string; courseCode?: string } = {}
): Promise<Buffer> {
  const cacheKey = `note_v5_${noteId}`;

  const cachedMem = noteBufferCache.get(cacheKey);
  if (cachedMem && Date.now() - cachedMem.timestamp < NOTE_CACHE_TTL) {
    return cachedMem.buffer;
  }

  const cacheDir = path.join(os.tmpdir(), 'diusync_notes_pdf');
  const cacheFilePath = path.join(cacheDir, `${noteId}_v5.pdf`);

  try {
    if (fs.existsSync(cacheFilePath)) {
      const diskBuf = fs.readFileSync(cacheFilePath);
      noteBufferCache.set(cacheKey, { buffer: diskBuf, timestamp: Date.now() });
      return diskBuf;
    }
  } catch (_readErr) {}

  const rawBytes = await fetchRawBytes();
  const processedBytes = await processAndWatermarkNotePdf(rawBytes, {
    title: meta.title,
    courseCode: meta.courseCode,
    noteId,
  });

  const processedBuffer = Buffer.from(processedBytes);

  try {
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    fs.writeFileSync(cacheFilePath, processedBuffer);
  } catch (_writeErr) {}

  noteBufferCache.set(cacheKey, { buffer: processedBuffer, timestamp: Date.now() });
  return processedBuffer;
}
