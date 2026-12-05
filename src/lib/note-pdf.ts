import fs from 'fs';
import os from 'os';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// --------------------------------------------------------------------------
// AUTHENTIC HIGH-FIDELITY NOTE PDF SCANNING, WHITENING & WATERMARKING
// --------------------------------------------------------------------------
const noteBufferCache = new Map<string, { buffer: Buffer; timestamp: number }>();
const NOTE_CACHE_TTL = 30 * 60 * 1000; // 30 minutes in RAM

export async function processAndWatermarkNotePdf(
  rawBytes: Uint8Array | Buffer,
  options: { title?: string; courseCode?: string; noteId?: string } = {}
): Promise<Uint8Array> {
  const { courseCode = '' } = options;
  try {
    const [pdfjs, sharpModule, { pathToFileURL }, { createRequire }] = await Promise.all([
      // @ts-ignore
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      // @ts-ignore
      import('sharp'),
      import('url'),
      import('module'),
    ]);
    const sharp = sharpModule.default || sharpModule;

    let createCanvas: (w: number, h: number) => any;
    try {
      const canvasMod = await import('@napi-rs/canvas');
      createCanvas = canvasMod.createCanvas || (canvasMod as any).default?.createCanvas;
    } catch (_impErr) {
      const req = createRequire(process.cwd() + '/package.json');
      createCanvas = req('@napi-rs/canvas').createCanvas;
    }

    try {
      const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
      if (fs.existsSync(workerPath)) {
        pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
      }
    } catch (_workerErr) {}

    const standardFontsDir = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'standard_fonts');
    const standardFontDataUrl = fs.existsSync(standardFontsDir)
      ? pathToFileURL(standardFontsDir).href + '/'
      : undefined;

    const doc = await pdfjs.getDocument({
      data: new Uint8Array(rawBytes),
      standardFontDataUrl,
    } as any).promise;

    const newDoc = await PDFDocument.create();
    const maxPagesToProcess = Math.min(doc.numPages, 50);

    for (let pageNum = 1; pageNum <= maxPagesToProcess; pageNum++) {
      const page = await doc.getPage(pageNum);
      const scale = 1.6;
      const viewport = page.getViewport({ scale });
      const { width: ptWidth, height: ptHeight } = page.getViewport({ scale: 1.0 });

      const canvas = createCanvas(viewport.width, viewport.height);
      const ctx = canvas.getContext('2d');

      await page.render({
        canvas: canvas as any,
        canvasContext: ctx as any,
        viewport: viewport,
      }).promise;

      const imgWidth = Math.round(viewport.width);
      const imgHeight = Math.round(viewport.height);
      const imgData = ctx.getImageData(0, 0, imgWidth, imgHeight);
      const data = imgData.data;

      // Adaptive Background Whitening tuned for study notes & handwriting
      const blockSize = Math.round(28 * scale);
      const dsW = Math.ceil(imgWidth / blockSize);
      const dsH = Math.ceil(imgHeight / blockSize);
      const bgGrid = new Float32Array(dsW * dsH);

      for (let dy = 0; dy < dsH; dy++) {
        for (let dx = 0; dx < dsW; dx++) {
          let maxLum = 0;
          const startY = dy * blockSize;
          const endY = Math.min(imgHeight, (dy + 1) * blockSize);
          const startX = dx * blockSize;
          const endX = Math.min(imgWidth, (dx + 1) * blockSize);
          for (let y = startY; y < endY; y += 2) {
            for (let x = startX; x < endX; x += 2) {
              const idx = (y * imgWidth + x) * 4;
              const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
              if (lum > maxLum) maxLum = lum;
            }
          }
          bgGrid[dy * dsW + dx] = Math.max(130, maxLum);
        }
      }

      // Smooth background illumination grid (5x5 moving average)
      const smoothBg = new Float32Array(dsW * dsH);
      for (let dy = 0; dy < dsH; dy++) {
        for (let dx = 0; dx < dsW; dx++) {
          let sum = 0, count = 0;
          for (let sy = -2; sy <= 2; sy++) {
            for (let sx = -2; sx <= 2; sx++) {
              const ny = dy + sy, nx = dx + sx;
              if (nx >= 0 && nx < dsW && ny >= 0 && ny < dsH) {
                sum += bgGrid[ny * dsW + nx];
                count++;
              }
            }
          }
          smoothBg[dy * dsW + dx] = sum / count;
        }
      }

      // Pixel-wise contrast normalization & camera border cleaning
      for (let y = 0; y < imgHeight; y++) {
        const fy = y / blockSize;
        const y0 = Math.max(0, Math.min(dsH - 1, Math.floor(fy)));
        const y1 = Math.max(0, Math.min(dsH - 1, y0 + 1));
        const ty = fy - y0;

        for (let x = 0; x < imgWidth; x++) {
          const idx = (y * imgWidth + x) * 4;

          // Clear outer mobile camera crop noise
          const isEdge =
            x < imgWidth * 0.015 ||
            x > imgWidth * 0.985 ||
            y < imgHeight * 0.015 ||
            y > imgHeight * 0.985;
          if (isEdge) {
            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
            continue;
          }

          const fx = x / blockSize;
          const x0 = Math.max(0, Math.min(dsW - 1, Math.floor(fx)));
          const x1 = Math.max(0, Math.min(dsW - 1, x0 + 1));
          const tx = fx - x0;

          const b00 = smoothBg[y0 * dsW + x0];
          const b10 = smoothBg[y0 * dsW + x1];
          const b01 = smoothBg[y1 * dsW + x0];
          const b11 = smoothBg[y1 * dsW + x1];
          const localPaper = (b00 * (1 - tx) + b10 * tx) * (1 - ty) + (b01 * (1 - tx) + b11 * tx) * ty;

          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const ratio = lum / Math.max(1, localPaper);

          const low = 0.52;
          const high = 0.72;

          if (ratio >= high) {
            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
          } else if (ratio <= low) {
            const factor = 0.85;
            data[idx] = Math.round(r * factor);
            data[idx + 1] = Math.round(g * factor);
            data[idx + 2] = Math.round(b * factor);
          } else {
            const t = (ratio - low) / (high - low);
            const smoothT = t * t * (3 - 2 * t);
            data[idx] = Math.round(r * (1 - smoothT) + 255 * smoothT);
            data[idx + 1] = Math.round(g * (1 - smoothT) + 255 * smoothT);
            data[idx + 2] = Math.round(b * (1 - smoothT) + 255 * smoothT);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // 1. DIUSync Official Top Header Bar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, imgWidth, Math.round(26 * scale));
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(26 * scale));
      ctx.lineTo(imgWidth, Math.round(26 * scale));
      ctx.stroke();

      // Brand badge
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(Math.round(14 * scale), Math.round(7 * scale), Math.round(48 * scale), Math.round(13 * scale), Math.round(3 * scale));
      ctx.fill();

      ctx.font = `bold ${Math.round(7.5 * scale)}px sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DIUSYNC', Math.round(38 * scale), Math.round(13.5 * scale));

      ctx.font = `bold ${Math.round(7.5 * scale)}px sans-serif`;
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.fillText(
        courseCode ? `${courseCode} · Official Hand Note Archive` : 'Official Hand Note Archive',
        Math.round(68 * scale),
        Math.round(13.5 * scale)
      );

      ctx.font = `${Math.round(7 * scale)}px sans-serif`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText(
        'Daffodil International University · Verified Hand Note',
        imgWidth - Math.round(14 * scale),
        Math.round(13.5 * scale)
      );

      // 2. DIUSync Bottom Trace Bar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, imgHeight - Math.round(18 * scale), imgWidth, Math.round(18 * scale));
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, imgHeight - Math.round(18 * scale));
      ctx.lineTo(imgWidth, imgHeight - Math.round(18 * scale));
      ctx.stroke();

      ctx.font = `${Math.round(6 * scale)}px sans-serif`;
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `diusync.com · Verified Academic Repository · Page ${pageNum} of ${doc.numPages}`,
        Math.round(14 * scale),
        imgHeight - Math.round(9 * scale)
      );

      ctx.font = `${Math.round(6 * scale)}px sans-serif`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText('Certified Clean Archival Copy · Protected', imgWidth - Math.round(14 * scale), imgHeight - Math.round(9 * scale));

      // 3. Triple Diagonal Watermark
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.font = `bold ${Math.round(20 * scale)}px sans-serif`;
      ctx.fillStyle = 'rgba(37, 99, 235, 0.065)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const wmPositions = [
        { x: imgWidth * 0.5, y: imgHeight * 0.28 },
        { x: imgWidth * 0.5, y: imgHeight * 0.52 },
        { x: imgWidth * 0.5, y: imgHeight * 0.76 },
      ];

      for (const pos of wmPositions) {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate((-25 * Math.PI) / 180);
        ctx.fillText('DIUSYNC.COM · VERIFIED HAND NOTE', 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const jpgBuf = await sharp(canvas.toBuffer('image/png'))
        .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
        .toBuffer();

      const embeddedImg = await newDoc.embedJpg(jpgBuf);
      const newPage = newDoc.addPage([ptWidth, ptHeight]);
      newPage.drawImage(embeddedImg, {
        x: 0,
        y: 0,
        width: ptWidth,
        height: ptHeight,
      });
    }

    if (newDoc.getPageCount() > 0) {
      return await newDoc.save();
    }
  } catch (err) {
    console.error('Error in universal handnote watermark processor, falling back:', err);
  }

  // Graceful Fallback with pdf-lib
  try {
    const doc = await PDFDocument.load(rawBytes);
    const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      page.drawRectangle({
        x: 0,
        y: height - 23,
        width: width,
        height: 23,
        color: rgb(1, 1, 1),
      });
      page.drawLine({
        start: { x: 0, y: height - 23 },
        end: { x: width, y: height - 23 },
        thickness: 0.5,
        color: rgb(0.824, 0.824, 0.824),
      });
      page.drawText('DIUSYNC · Official Hand Note Archive', {
        x: 12,
        y: height - 15,
        size: 8,
        font: helveticaBold,
        color: rgb(0.145, 0.388, 0.922),
      });
    }
    return await doc.save();
  } catch (_e) {
    return rawBytes;
  }
}

/**
 * Retrieves the cached whitened & watermarked note PDF from tmp disk/memory or processes it on-demand.
 */
export async function getCachedOrProcessNotePdf(
  noteId: string,
  fetchRawBytes: () => Promise<Buffer>,
  meta: { title?: string; courseCode?: string } = {}
): Promise<Buffer> {
  const cacheKey = `note_v1_${noteId}`;

  // 1. In-memory Cache Check (< 0.1ms)
  const cachedMem = noteBufferCache.get(cacheKey);
  if (cachedMem && Date.now() - cachedMem.timestamp < NOTE_CACHE_TTL) {
    return cachedMem.buffer;
  }

  // 2. Persistent /tmp Disk Cache Check (< 1ms; safe on read-only serverless fs)
  const cacheDir = path.join(os.tmpdir(), 'diusync_notes_pdf');
  const cacheFilePath = path.join(cacheDir, `${noteId}.pdf`);

  try {
    if (fs.existsSync(cacheFilePath)) {
      const diskBuf = fs.readFileSync(cacheFilePath);
      noteBufferCache.set(cacheKey, { buffer: diskBuf, timestamp: Date.now() });
      return diskBuf;
    }
  } catch (_readErr) {}

  // 3. Process On-Demand
  const rawBytes = await fetchRawBytes();
  const processedBytes = await processAndWatermarkNotePdf(rawBytes, {
    title: meta.title,
    courseCode: meta.courseCode,
    noteId,
  });

  const processedBuffer = Buffer.from(processedBytes);

  // Write to writable temp cache
  try {
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    fs.writeFileSync(cacheFilePath, processedBuffer);
  } catch (_writeErr) {}

  // Store in memory
  noteBufferCache.set(cacheKey, { buffer: processedBuffer, timestamp: Date.now() });
  return processedBuffer;
}
