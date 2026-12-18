import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import zlib from 'zlib';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface Department {
  id: number;
  name: string;
  shortName: string;
  publishedCount: number;
}

export interface Course {
  id: number;
  name: string;
  departmentId: number;
  departmentShortName?: string;
  departmentName?: string;
  publishedCount: number;
  aliases?: string[];
}

export interface QuestionSummary {
  id: number;
  department: { id: number; name: string; shortName: string };
  course: { id: number; name: string };
  semester: { id: number; name: string };
  examType: { id: number; name: string };
  viewCount?: number;
  viewsToday?: number | null;
  submissionCounts: {
    published: number;
    pendingReview?: number;
    rejected?: number;
  };
}

export interface Submission {
  id: number;
  status: string;
  fileSize: number;
  createdAt: string;
  likeCount?: number;
  dislikeCount?: number;
  viewCount?: number;
  section?: string | null;
  batch?: string | null;
  uploader?: {
    id: string;
    username?: string;
    name: string;
    image?: string;
  };
  fileUrl: string;
  fileId?: string; // Clean 12-char ID, e.g. "082c4edd94d2"
  cleanFileUrl?: string; // Clean URL: /questionbank/file/{dept}/{10char}.pdf
  copyCode?: string; // Clean 6-char code, e.g. "082c4e"
  text?: string;
}

export interface QuestionDetail extends QuestionSummary {
  submissions: Submission[];
  viewToken?: string;
}

export interface ExamType {
  id: number;
  name: string;
}

export interface Semester {
  id: number;
  name: string;
}

export interface QuestionBankHomeData {
  papers: number;
  courseTotal: number;
  popularQuestions: QuestionSummary[];
  newestQuestions: QuestionSummary[];
  departments: Department[];
  semesters?: Semester[];
  examTypes?: ExamType[];
}

// -------------------------------------------------------------
// Semester and Exam Type Recency Helpers & Comparator
// -------------------------------------------------------------
export {
  getSemesterWeight,
  getExamTypeRank,
  compareQuestionsByRecency,
} from './questionbank-sorting';
import { compareQuestionsByRecency } from './questionbank-sorting';

// -------------------------------------------------------------
// PDF Clean ID Registry & Persistence
// -------------------------------------------------------------
const REGISTRY_FILE = path.join(process.cwd(), 'src', 'lib', 'pdf_registry.json');
let fileRegistry: Record<string, string> = {};

function initRegistry() {
  try {
    const dir = path.dirname(REGISTRY_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(REGISTRY_FILE)) {
      fileRegistry = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
    }
  } catch (e) {
    fileRegistry = {};
  }
}
initRegistry();

export function getCleanPdfCode(fileUrl: string): string {
  if (!fileUrl) return '';
  const hashHex = crypto.createHash('sha256').update(fileUrl).digest('hex').slice(0, 14);
  const base36 = BigInt('0x' + hashHex).toString(36).padStart(10, '0');
  return base36.slice(0, 10).toLowerCase();
}

const RTDB_FILES_BASE = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  'https://diusyncs-default-rtdb.firebaseio.com'
).replace(/\/+$/, '');

const g = globalThis as unknown as {
  __diusyncFileRegistry?: Record<string, string>;
  __diusyncBundleRegistry?: Record<string, string[]>;
};
const bundleRegistry: Record<string, string[]> =
  g.__diusyncBundleRegistry || (g.__diusyncBundleRegistry = {});

export function registerCleanPdfFile(fileUrl: string, dept = 'diu'): string {
  if (!fileUrl) return '';
  const code = getCleanPdfCode(fileUrl);
  if (g.__diusyncFileRegistry?.[code] !== fileUrl || fileRegistry[code] !== fileUrl) {
    fileRegistry[code] = fileUrl;
    if (!g.__diusyncFileRegistry) g.__diusyncFileRegistry = fileRegistry;
    g.__diusyncFileRegistry[code] = fileUrl;
    try {
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify(fileRegistry, null, 2));
    } catch (_e) {}
    fetch(`${RTDB_FILES_BASE}/questionbank_files/${code}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: fileUrl, dept: dept.toLowerCase(), updatedAt: Date.now() }),
    }).catch(() => {});
  }
  return code;
}

export function registerCleanPdfBundle(bundleKey: string, urls: string[], dept = 'bba'): string {
  const validUrls = urls.filter((u) => typeof u === 'string' && u.startsWith('https://'));
  if (validUrls.length === 0) return '';
  if (validUrls.length === 1) return registerCleanPdfFile(validUrls[0], dept);

  const code = getCleanPdfCode(`bundle:${bundleKey}:${validUrls[0]}`);
  if (!bundleRegistry[code]) {
    bundleRegistry[code] = validUrls;
    try {
      const existing = fs.existsSync(REGISTRY_FILE)
        ? JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'))
        : fileRegistry;
      existing[`bundle_${code}`] = validUrls;
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify(existing, null, 2));
    } catch (_e) {}
    fetch(`${RTDB_FILES_BASE}/questionbank_files/${code}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: validUrls, dept: dept.toLowerCase(), updatedAt: Date.now() }),
    }).catch(() => {});
  }
  return code;
}

export async function resolveCleanPdfEntry(
  codeWithOptionalPdf: string,
  deptHint?: string
): Promise<{ url?: string; urls?: string[] } | null> {
  const cleanCode = codeWithOptionalPdf.replace(/\.pdf$/i, '').trim().toLowerCase();
  if (!cleanCode) return null;

  if (bundleRegistry[cleanCode]?.length) {
    return { urls: bundleRegistry[cleanCode] };
  }
  if (g.__diusyncFileRegistry?.[cleanCode]) {
    return { url: g.__diusyncFileRegistry[cleanCode] };
  }
  if (fileRegistry[cleanCode]) {
    return { url: fileRegistry[cleanCode] };
  }

  try {
    if (fs.existsSync(REGISTRY_FILE)) {
      const disk = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
      if (Array.isArray(disk[`bundle_${cleanCode}`]) && disk[`bundle_${cleanCode}`].length > 0) {
        bundleRegistry[cleanCode] = disk[`bundle_${cleanCode}`];
        return { urls: bundleRegistry[cleanCode] };
      }
      if (typeof disk[cleanCode] === 'string') {
        fileRegistry[cleanCode] = disk[cleanCode];
        return { url: disk[cleanCode] };
      }
    }
  } catch (_e) {}

  try {
    const rtdbRes = await fetch(`${RTDB_FILES_BASE}/questionbank_files/${cleanCode}.json`, {
      cache: 'no-store',
    });
    if (rtdbRes.ok) {
      const record = await rtdbRes.json();
      if (Array.isArray(record?.urls) && record.urls.length > 0) {
        bundleRegistry[cleanCode] = record.urls;
        return { urls: record.urls };
      }
      if (record?.url && typeof record.url === 'string') {
        fileRegistry[cleanCode] = record.url;
        return { url: record.url };
      }
    }
  } catch (_e) {}

  // Deterministic cold-start fallback for BBA questions (no DB required)
  if (!deptHint || deptHint.toLowerCase() === 'bba') {
    try {
      const { fetchBbaQuestions } = await import('@/lib/bba-questions');
      const bbaAll = await fetchBbaQuestions();
      for (const bq of bbaAll) {
        if (bq.fileUrls.length > 1) {
          const bCode = getCleanPdfCode(`bundle:${bq.uuid}:${bq.fileUrls[0]}`);
          if (bCode === cleanCode) {
            bundleRegistry[cleanCode] = bq.fileUrls;
            return { urls: bq.fileUrls };
          }
        }
        const fCode = getCleanPdfCode(bq.fileUrl);
        if (fCode === cleanCode) {
          fileRegistry[cleanCode] = bq.fileUrl;
          return { url: bq.fileUrl };
        }
      }
    } catch (_e) {}
  }

  const fallback = await resolvePdfFile(cleanCode);
  return fallback ? { url: fallback } : null;
}

export async function resolveCleanPdfFile(codeWithOptionalPdf: string): Promise<string | null> {
  const entry = await resolveCleanPdfEntry(codeWithOptionalPdf);
  return entry?.url || entry?.urls?.[0] || null;
}

export function registerPdfFile(fileUrl: string): string {
  if (!fileUrl) return '';
  const match = fileUrl.match(/([a-f0-9]{8})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{4})-?([a-f0-9]{12})/i);
  let id12 = '';
  if (match) {
    id12 = (match[1] + match[2]).toLowerCase(); // Exactly 12 characters
  } else {
    id12 = crypto.createHash('md5').update(fileUrl).digest('hex').slice(0, 12);
  }

  if (fileRegistry[id12] !== fileUrl) {
    fileRegistry[id12] = fileUrl;
    try {
      fs.writeFileSync(REGISTRY_FILE, JSON.stringify(fileRegistry, null, 2));
    } catch (e) {}
  }

  return id12;
}

export async function resolvePdfFile(idWithOptionalPdf: string): Promise<string | null> {
  const cleanId = idWithOptionalPdf.replace(/\.pdf$/i, '').trim().toLowerCase();

  if (fileRegistry[cleanId]) {
    return fileRegistry[cleanId];
  }

  try {
    if (fs.existsSync(REGISTRY_FILE)) {
      fileRegistry = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
      if (fileRegistry[cleanId]) return fileRegistry[cleanId];
    }
  } catch (e) {}

  // If cleanId is a full 36-char UUID
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(cleanId)) {
    const directUrl = `https://files.ourdiu.com/watermarked/${cleanId}.pdf`;
    registerPdfFile(directUrl);
    return directUrl;
  }

  // If cleanId is a numeric question ID (e.g. "1884", "410")
  if (/^\d+$/.test(cleanId)) {
    try {
      const qDetail = await fetchQuestionDetail(Number(cleanId));
      if (qDetail?.submissions && qDetail.submissions.length > 0) {
        for (const sub of qDetail.submissions) {
          if (sub.fileUrl) {
            registerPdfFile(sub.fileUrl);
            return sub.fileUrl;
          }
        }
      }
    } catch (e) {}
  }

  // Fallback: warm up home data & search to register any missing papers
  try {
    const homeData = await fetchQuestionBankHome();
    const allQuestions = [...(homeData.popularQuestions || []), ...(homeData.newestQuestions || [])];
    for (const q of allQuestions) {
      if (q.id) {
        await fetchQuestionDetail(q.id);
        if (fileRegistry[cleanId]) return fileRegistry[cleanId];
      }
    }
  } catch (e) {}

  return fileRegistry[cleanId] || null;
}


// -------------------------------------------------------------
// Watermark Cleaner & DIUSync Watermark Processor
// -------------------------------------------------------------
// Polyfill Math.sumPrecise if not available in current Node runtime to avoid pdf.js warnings
if (typeof (Math as any).sumPrecise !== 'function') {
  (Math as any).sumPrecise = function (values: Iterable<number>) {
    let sum = 0;
    for (const v of values) sum += v;
    return sum;
  };
}

function cleanQuestionPaperCanvas(
  ctx: any,
  imgWidth: number,
  imgHeight: number,
  scale: number,
  options: { trimDeskMargins?: boolean } = {}
): void {
  const { trimDeskMargins = true } = options;
  const imgData = ctx.getImageData(0, 0, imgWidth, imgHeight);
  const data = imgData.data;

  // 1. Universal Adaptive Document Background Whitening
  const blockSize = Math.max(16, Math.round(32 * (scale / 2.0)));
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
      bgGrid[dy * dsW + dx] = Math.max(140, maxLum);
    }
  }

  const smoothBg = new Float32Array(dsW * dsH);
  for (let dy = 0; dy < dsH; dy++) {
    for (let dx = 0; dx < dsW; dx++) {
      let sum = 0;
      let count = 0;
      for (let sy = -2; sy <= 2; sy++) {
        for (let sx = -2; sx <= 2; sx++) {
          const ny = dy + sy;
          const nx = dx + sx;
          if (nx >= 0 && nx < dsW && ny >= 0 && ny < dsH) {
            sum += bgGrid[ny * dsW + nx];
            count++;
          }
        }
      }
      smoothBg[dy * dsW + dx] = sum / count;
    }
  }

  for (let y = 0; y < imgHeight; y++) {
    const fy = y / blockSize;
    const y0 = Math.max(0, Math.min(dsH - 1, Math.floor(fy)));
    const y1 = Math.max(0, Math.min(dsH - 1, y0 + 1));
    const ty = fy - y0;

    for (let x = 0; x < imgWidth; x++) {
      const idx = (y * imgWidth + x) * 4;

      if (trimDeskMargins) {
        const isDesk =
          x < imgWidth * 0.065 ||
          x > imgWidth * 0.955 ||
          y < imgHeight * 0.045 ||
          y > imgHeight * 0.938 ||
          (y > imgHeight * 0.915 && (x < imgWidth * 0.35 || x > imgWidth * 0.65)) ||
          (y < imgHeight * 0.33 && (x < imgWidth * 0.085 || x > imgWidth * 0.915));

        if (isDesk) {
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          continue;
        }
      }

      const fx = x / blockSize;
      const x0 = Math.max(0, Math.min(dsW - 1, Math.floor(fx)));
      const x1 = Math.max(0, Math.min(dsW - 1, x0 + 1));
      const tx = fx - x0;

      const b00 = smoothBg[y0 * dsW + x0];
      const b10 = smoothBg[y0 * dsW + x1];
      const b01 = smoothBg[y1 * dsW + x0];
      const b11 = smoothBg[y1 * dsW + x1];
      const localPaper =
        (b00 * (1 - tx) + b10 * tx) * (1 - ty) + (b01 * (1 - tx) + b11 * tx) * ty;

      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      if (b > r + 3 || g > r + 5) {
        const maxC = Math.max(r, g, b);
        r = maxC;
        g = maxC;
        b = maxC;
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const ratio = lum / Math.max(1, localPaper);

      let val: number;
      const low = 0.56;
      const high = 0.66;

      if (ratio >= high) {
        val = 255;
      } else if (ratio <= low) {
        val = 0;
      } else {
        const t = (ratio - low) / (high - low);
        const smoothT = t * t * t * (t * (t * 6 - 15) + 10);
        val = Math.round(smoothT * 255);
      }

      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
    }
  }

  // Single-pass despeckle to eliminate isolated scanner dust specks
  for (let y = 1; y < imgHeight - 1; y++) {
    for (let x = 1; x < imgWidth - 1; x++) {
      const idx = (y * imgWidth + x) * 4;
      if (data[idx] < 128) {
        let darkNeighbors = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (data[((y + dy) * imgWidth + (x + dx)) * 4] < 160) {
              darkNeighbors++;
            }
          }
        }
        if (darkNeighbors <= 1) {
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export async function processAndWatermarkPdf(rawBytes: Uint8Array | Buffer): Promise<Uint8Array> {
  try {
    const [pdfjs, sharpModule, { pathToFileURL }, { createRequire }] = await Promise.all([
      // @ts-ignore
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('sharp'),
      import('url'),
      import('module'),
    ]);
    const sharp = sharpModule.default || sharpModule;

    // Load native canvas module robustly from project root
    let createCanvas: (w: number, h: number) => any;
    let GlobalFonts: any = null;
    try {
      const canvasMod = await import('@napi-rs/canvas');
      createCanvas = canvasMod.createCanvas || (canvasMod as any).default?.createCanvas;
      GlobalFonts = canvasMod.GlobalFonts || (canvasMod as any).default?.GlobalFonts;
    } catch (_impErr) {
      const req = createRequire(process.cwd() + '/package.json');
      const canvasReq = req('@napi-rs/canvas');
      createCanvas = canvasReq.createCanvas;
      GlobalFonts = canvasReq.GlobalFonts;
    }

    // Register bundled TTF fonts so canvas text renders identically on Vercel Linux & Windows
    let sansFamily = 'sans-serif';
    let sansBoldFamily = 'sans-serif';
    try {
      if (GlobalFonts?.registerFromPath) {
        const regPath = path.join(process.cwd(), 'public', 'fonts', 'diusync-sans.ttf');
        const boldPath = path.join(process.cwd(), 'public', 'fonts', 'diusync-sans-bold.ttf');
        if (fs.existsSync(regPath)) {
          GlobalFonts.registerFromPath(regPath, 'DIUSans');
          sansFamily = 'DIUSans, sans-serif';
        }
        if (fs.existsSync(boldPath)) {
          GlobalFonts.registerFromPath(boldPath, 'DIUSansBold');
          sansBoldFamily = 'DIUSansBold, DIUSans, sans-serif';
        }
      }
    } catch (_fontErr) {}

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
    const helvetica = await newDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await newDoc.embedFont(StandardFonts.HelveticaBold);

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const scale = 2.0; // Crisp 144 DPI render with ~40% lower CPU cost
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
      cleanQuestionPaperCanvas(ctx, imgWidth, imgHeight, scale, { trimDeskMargins: true });

      // 1. DIUSync Studio Top Header Bar (permanently baked into raster pixels)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, imgWidth, Math.round(26 * scale));
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(26 * scale));
      ctx.lineTo(imgWidth, Math.round(26 * scale));
      ctx.stroke();

      // Brand badge on top left
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(Math.round(14 * scale), Math.round(7 * scale), Math.round(46 * scale), Math.round(13 * scale), Math.round(3 * scale));
      ctx.fill();

      ctx.font = `bold ${Math.round(7.5 * scale)}px ${sansBoldFamily}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DIUSYNC', Math.round(37 * scale), Math.round(13.5 * scale));

      ctx.font = `bold ${Math.round(7.5 * scale)}px ${sansBoldFamily}`;
      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.fillText('Official Question Bank Archive', Math.round(66 * scale), Math.round(13.5 * scale));

      // Right header title
      ctx.font = `${Math.round(7 * scale)}px ${sansFamily}`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText('Daffodil International University · Verified Paper', imgWidth - Math.round(14 * scale), Math.round(13.5 * scale));

      // 2. DIUSync Bottom Trace Bar (permanently baked into raster pixels)
      ctx.font = `${Math.round(6 * scale)}px ${sansFamily}`;
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('diusync.com  ·  Verified Academic Repository', Math.round(14 * scale), imgHeight - Math.round(7 * scale));

      ctx.font = `${Math.round(6 * scale)}px ${sansFamily}`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText('Certified Clean Archival Copy  ·  Protected', imgWidth - Math.round(14 * scale), imgHeight - Math.round(7 * scale));

      // 3. Triple Diagonal Permanent Anti-Theft Watermark (pixel-baked multiply, uncopyable)
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.font = `bold ${Math.round(21 * scale)}px ${sansBoldFamily}`;
      ctx.fillStyle = 'rgba(30, 58, 138, 0.08)';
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
        ctx.rotate(-25 * Math.PI / 180);
        ctx.fillText('DIUSYNC.COM  ·  OFFICIAL ARCHIVE', 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const jpgBuf = await sharp(canvas.toBuffer('image/png'))
        .jpeg({ quality: 96, chromaSubsampling: '4:4:4' })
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
    console.error('Error in universal watermark processor, falling back:', err);
  }

  // Fallback: If pdfjs extraction fails (e.g. serverless), draw full DIUSync branding & watermarks using pdf-lib
  try {
    const doc = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
    const helvetica = await doc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const page of doc.getPages()) {
      const box = page.getCropBox() || page.getMediaBox();
      const bx = box.x || 0;
      const by = box.y || 0;
      const width = box.width;
      const height = box.height;

      // 1. Top white header strip + divider
      page.drawRectangle({
        x: bx,
        y: by + height - 26,
        width: width,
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
        width: 46,
        height: 13,
        color: rgb(0.145, 0.388, 0.922),
      });
      page.drawText('DIUSYNC', {
        x: bx + 19,
        y: by + height - 16,
        size: 7.5,
        font: helveticaBold,
        color: rgb(1, 1, 1),
      });
      page.drawText('Official Question Bank Archive', {
        x: bx + 66,
        y: by + height - 16,
        size: 7.5,
        font: helveticaBold,
        color: rgb(0.2, 0.255, 0.333),
      });
      const rightLabel = 'Daffodil International University · Verified Paper';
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
        width: width,
        height: 18,
        color: rgb(1, 1, 1),
        opacity: 0.9,
      });
      page.drawText('diusync.com  ·  Verified Academic Repository', {
        x: bx + 14,
        y: by + 6,
        size: 6,
        font: helvetica,
        color: rgb(0.392, 0.455, 0.545),
      });
      const botRight = 'Certified Clean Archival Copy  ·  Protected';
      const botRightW = helvetica.widthOfTextAtSize(botRight, 6);
      page.drawText(botRight, {
        x: bx + Math.max(200, width - 14 - botRightW),
        y: by + 6,
        size: 6,
        font: helvetica,
        color: rgb(0.58, 0.639, 0.722),
      });

      // 3. Triple Diagonal Permanent Anti-Theft Watermark
      const wmText = 'DIUSYNC.COM  ·  OFFICIAL ARCHIVE';
      const wmSize = Math.max(16, Math.min(22, width * 0.035));
      const wmW = helveticaBold.widthOfTextAtSize(wmText, wmSize);
      const rad = (-25 * Math.PI) / 180;
      for (const yRatio of [0.26, 0.52, 0.76]) {
        page.drawText(wmText, {
          x: bx + width * 0.5 - (wmW * 0.5) * Math.cos(rad),
          y: by + height * yRatio - (wmW * 0.5) * Math.sin(rad),
          size: wmSize,
          font: helveticaBold,
          color: rgb(0.118, 0.227, 0.541),
          opacity: 0.13,
          rotate: degrees(-25),
        });
      }
    }
    return await doc.save();
  } catch (_e) {
    return rawBytes;
  }
}

export async function processImagesToWatermarkedPdf(imageBuffers: Buffer[]): Promise<Uint8Array> {
  const [sharpModule, { createRequire }] = await Promise.all([
    import('sharp'),
    import('module'),
  ]);
  const sharp = sharpModule.default || sharpModule;

  let createCanvas: (w: number, h: number) => any;
  let loadImage: (src: Buffer) => Promise<any>;
  let GlobalFonts: any = null;
  try {
    const canvasMod = await import('@napi-rs/canvas');
    createCanvas = canvasMod.createCanvas || (canvasMod as any).default?.createCanvas;
    loadImage = canvasMod.loadImage || (canvasMod as any).default?.loadImage;
    GlobalFonts = canvasMod.GlobalFonts || (canvasMod as any).default?.GlobalFonts;
  } catch (_impErr) {
    const req = createRequire(process.cwd() + '/package.json');
    const canvasReq = req('@napi-rs/canvas');
    createCanvas = canvasReq.createCanvas;
    loadImage = canvasReq.loadImage;
    GlobalFonts = canvasReq.GlobalFonts;
  }

  let sansFamily = 'sans-serif';
  let sansBoldFamily = 'sans-serif';
  try {
    if (GlobalFonts?.registerFromPath) {
      const regPath = path.join(process.cwd(), 'public', 'fonts', 'diusync-sans.ttf');
      const boldPath = path.join(process.cwd(), 'public', 'fonts', 'diusync-sans-bold.ttf');
      if (fs.existsSync(regPath)) {
        GlobalFonts.registerFromPath(regPath, 'DIUSans');
        sansFamily = 'DIUSans, sans-serif';
      }
      if (fs.existsSync(boldPath)) {
        GlobalFonts.registerFromPath(boldPath, 'DIUSansBold');
        sansBoldFamily = 'DIUSansBold, DIUSans, sans-serif';
      }
    }
  } catch (_fontErr) {}

  const newDoc = await PDFDocument.create();

  for (const imgBuf of imageBuffers) {
    const pngBuf = await sharp(imgBuf)
      .rotate()
      .resize({ width: 1400, kernel: sharp.kernel.lanczos3 })
      .sharpen()
      .png()
      .toBuffer();

    const img = await loadImage(pngBuf);
    const imgWidth = img.width;
    const imgHeight = img.height;
    const ptWidth = 595.28;
    const scale = imgWidth / ptWidth;
    const ptHeight = imgHeight / scale;

    const canvas = createCanvas(imgWidth, imgHeight);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, imgWidth, imgHeight);
    ctx.drawImage(img, 0, 0, imgWidth, imgHeight);

    cleanQuestionPaperCanvas(ctx, imgWidth, imgHeight, scale, { trimDeskMargins: false });

    // Top DIUSync Header Bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, imgWidth, Math.round(26 * scale));
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, Math.round(26 * scale));
    ctx.lineTo(imgWidth, Math.round(26 * scale));
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(Math.round(14 * scale), Math.round(7 * scale), Math.round(46 * scale), Math.round(13 * scale), Math.round(3 * scale));
    ctx.fill();

    ctx.font = `bold ${Math.round(7.5 * scale)}px ${sansBoldFamily}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DIUSYNC', Math.round(37 * scale), Math.round(13.5 * scale));

    ctx.font = `bold ${Math.round(7.5 * scale)}px ${sansBoldFamily}`;
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText('Official Question Bank Archive', Math.round(66 * scale), Math.round(13.5 * scale));

    ctx.font = `${Math.round(7 * scale)}px ${sansFamily}`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.fillText('Daffodil International University · Verified Paper', imgWidth - Math.round(14 * scale), Math.round(13.5 * scale));

    // Bottom trace bar
    ctx.font = `${Math.round(6 * scale)}px ${sansFamily}`;
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('diusync.com  ·  Verified Academic Repository', Math.round(14 * scale), imgHeight - Math.round(7 * scale));

    ctx.font = `${Math.round(6 * scale)}px ${sansFamily}`;
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.fillText('Certified Clean Archival Copy  ·  Protected', imgWidth - Math.round(14 * scale), imgHeight - Math.round(7 * scale));

    // Diagonal uncopyable watermark
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.font = `bold ${Math.round(21 * scale)}px ${sansBoldFamily}`;
    ctx.fillStyle = 'rgba(30, 58, 138, 0.08)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const yRatio of [0.28, 0.52, 0.76]) {
      ctx.save();
      ctx.translate(imgWidth * 0.5, imgHeight * yRatio);
      ctx.rotate((-25 * Math.PI) / 180);
      ctx.fillText('DIUSYNC.COM  ·  OFFICIAL ARCHIVE', 0, 0);
      ctx.restore();
    }
    ctx.restore();

    const jpgBuf = await sharp(canvas.toBuffer('image/png'))
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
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

  return await newDoc.save();
}

// -------------------------------------------------------------
// Turbo-stream Decoder & API Fetchers
// -------------------------------------------------------------
function decodeTurboStream(tokens: any[]): any {
  const memo = new Map<number, any>();

  function resolve(idx: number): any {
    if (idx === -5) return undefined;
    if (idx === -1) return null;
    if (idx === -2) return false;
    if (idx === -3) return true;
    if (idx === -4) return NaN;
    if (memo.has(idx)) return memo.get(idx);

    const val = tokens[idx];
    if (val === null || typeof val !== 'object') {
      return val;
    }

    if (Array.isArray(val)) {
      const arr: any[] = [];
      memo.set(idx, arr);
      for (const item of val) {
        arr.push(resolve(item));
      }
      return arr;
    }

    const obj: Record<string, any> = {};
    memo.set(idx, obj);
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('_')) {
        const keyIdx = parseInt(k.slice(1), 10);
        const resolvedKey = tokens[keyIdx];
        obj[resolvedKey] = resolve(v as number);
      } else {
        obj[k] = resolve(v as number);
      }
    }
    return obj;
  }

  return resolve(0);
}

let cachedHomeData: { data: QuestionBankHomeData; timestamp: number } | null = null;
let cachedCourses: { data: Course[]; timestamp: number } | null = null;
const CACHE_TTL = 3 * 60 * 1000;

export interface BrowseOptionsData {
  departments: Department[];
  courses: Course[];
  semesters: Semester[];
  examTypes: ExamType[];
}

let cachedBrowseOptions: { data: BrowseOptionsData; timestamp: number } | null = null;

export async function fetchBrowseOptions(): Promise<BrowseOptionsData> {
  const now = Date.now();
  if (cachedBrowseOptions && now - cachedBrowseOptions.timestamp < 5 * 60 * 1000) {
    return cachedBrowseOptions.data;
  }

  try {
    const res = await fetch('https://ourdiu.com/questions/browse.data', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        Accept: 'text/x-script, */*',
      },
      next: { revalidate: 300 },
    });

    if (res.ok) {
      const text = await res.text();
      const tokens = JSON.parse(text);
      const decoded = decodeTurboStream(tokens);
      const qData = decoded?.['routes/questions']?.data;
      if (qData) {
        const result: BrowseOptionsData = {
          departments: qData.departments || [],
          courses: qData.courses || [],
          semesters: qData.semesters || [],
          examTypes: qData.examTypes || [],
        };
        cachedBrowseOptions = { data: result, timestamp: now };
        return result;
      }
    }
  } catch (err) {
    console.error('Error fetching browse.data, falling back:', err);
  }

  // Fallback
  const [home, courses, semesters, examTypes] = await Promise.all([
    fetchQuestionBankHome(),
    fetchCourseSearchIndex(),
    fetchSemesters(),
    fetchExamTypes(),
  ]);

  const fallback: BrowseOptionsData = {
    departments: home.departments || [],
    courses: courses || [],
    semesters: semesters || [],
    examTypes: examTypes || [],
  };
  cachedBrowseOptions = { data: fallback, timestamp: now };
  return fallback;
}

export async function fetchQuestionBankHome(): Promise<QuestionBankHomeData> {
  const now = Date.now();
  if (cachedHomeData && now - cachedHomeData.timestamp < CACHE_TTL) {
    return cachedHomeData.data;
  }

  try {
    const res = await fetch('https://ourdiu.com/questions.data', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        Accept: 'text/x-script, */*',
      },
      next: { revalidate: 180 },
    });

    if (res.ok) {
      const text = await res.text();
      const tokens = JSON.parse(text);
      const decoded = decodeTurboStream(tokens);
      const homeRoute = decoded?.['routes/questions-home'];

      if (homeRoute) {
        const payload = homeRoute.data || homeRoute;
        const [semesters, examTypes, recentRes] = await Promise.all([
          fetchSemesters(),
          fetchExamTypes(),
          fetch('https://ourdiu.com/api/v1/questions?page=1&pageSize=30', {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            next: { revalidate: 180 },
          }).catch(() => null),
        ]);

        let newestQuestionsList = payload.newest || [];
        if (recentRes && recentRes.ok) {
          try {
            const rJson = await recentRes.json();
            if (rJson?.items && Array.isArray(rJson.items) && rJson.items.length > 0) {
              newestQuestionsList = rJson.items;
            }
          } catch {}
        }
        if (Array.isArray(newestQuestionsList)) {
          newestQuestionsList = [...newestQuestionsList].sort(compareQuestionsByRecency);
        }

        const result: QuestionBankHomeData = {
          papers: payload.papers || 2730,
          courseTotal: payload.courseTotal || 293,
          popularQuestions: payload.popular?.questions || [],
          newestQuestions: newestQuestionsList,
          departments: payload.departments || [],
          semesters,
          examTypes,
        };

        cachedHomeData = { data: result, timestamp: now };
        return result;
      }
    }
  } catch (err) {
    console.error('Error fetching questions.data, falling back to REST APIs:', err);
  }

  try {
    const [deptRes, questionsRes, coursesRes, semesters, examTypes] = await Promise.all([
      fetch('https://ourdiu.com/api/v1/departments', { next: { revalidate: 300 } }),
      fetch('https://ourdiu.com/api/v1/questions?page=1&pageSize=20', { next: { revalidate: 180 } }),
      fetch('https://ourdiu.com/questions/search-index', { next: { revalidate: 600 } }),
      fetchSemesters(),
      fetchExamTypes(),
    ]);

    const deptsJson = deptRes.ok ? await deptRes.json() : { items: [] };
    const questionsJson = questionsRes.ok ? await questionsRes.json() : { items: [], total: 2730 };
    const coursesJson = coursesRes.ok ? await coursesRes.json() : [];

    const sortedQuestions = Array.isArray(questionsJson.items)
      ? [...questionsJson.items].sort(compareQuestionsByRecency)
      : [];

    const result: QuestionBankHomeData = {
      papers: questionsJson.total || 2730,
      courseTotal: Array.isArray(coursesJson) ? coursesJson.length : 293,
      popularQuestions: questionsJson.items.slice(0, 4),
      newestQuestions: sortedQuestions.slice(0, 6),
      departments: deptsJson.items || [],
      semesters,
      examTypes,
    };

    cachedHomeData = { data: result, timestamp: now };
    return result;
  } catch (fallbackErr) {
    console.error('Fatal question bank fetch error:', fallbackErr);
    const [semesters, examTypes] = await Promise.all([
      fetchSemesters(),
      fetchExamTypes(),
    ]);
    return {
      papers: 2730,
      courseTotal: 293,
      popularQuestions: [],
      newestQuestions: [],
      departments: [],
      semesters,
      examTypes,
    };
  }
}

export async function fetchCourseSearchIndex(): Promise<Course[]> {
  const now = Date.now();
  if (cachedCourses && now - cachedCourses.timestamp < 10 * 60 * 1000) {
    return cachedCourses.data;
  }

  try {
    const res = await fetch('https://ourdiu.com/questions/search-index', {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 600 },
    });

    if (res.ok) {
      const data: Course[] = await res.json();
      cachedCourses = { data, timestamp: now };
      return data;
    }
  } catch (err) {
    console.error('Error fetching search-index:', err);
  }

  return [];
}

export async function fetchQuestionDetail(id: number | string): Promise<QuestionDetail | null> {
  try {
    const res = await fetch(`https://ourdiu.com/api/v1/questions/${id}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 120 },
    });

    if (res.ok) {
      const data: QuestionDetail = await res.json();
      // Register all submission files with clean 12-character IDs
      if (Array.isArray(data.submissions)) {
        const deptSlug =
          (data.department?.shortName || 'diu')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '') || 'diu';
        data.submissions.forEach((sub, idx) => {
          if (sub.fileUrl) {
            sub.fileId = registerPdfFile(sub.fileUrl);
            const cleanCode = registerCleanPdfFile(sub.fileUrl, deptSlug);
            if (cleanCode) {
              sub.cleanFileUrl = `/questionbank/file/${deptSlug}/${cleanCode}.pdf`;
            }
          }
          if (sub.fileId && sub.fileId.length >= 6) {
            sub.copyCode = sub.fileId.slice(0, 6).toLowerCase();
          } else {
            sub.copyCode = crypto
              .createHash('md5')
              .update(`${data.id}_${sub.id}_${idx}`)
              .digest('hex')
              .slice(0, 6)
              .toLowerCase();
          }
          sub.uploader = {
            id: 'diusync',
            name: 'DIU Sync',
          };
        });
      }
      return data;
    }
  } catch (err) {
    console.error(`Error fetching question ${id}:`, err);
  }
  return null;
}

export async function fetchCourseQuestions(
  courseId: number | string,
  page = 1,
  pageSize = 50
): Promise<{ items: QuestionSummary[]; total: number }> {
  try {
    const res = await fetch(
      `https://ourdiu.com/api/v1/questions?courseId=${courseId}&page=${page}&pageSize=${pageSize}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
        },
        next: { revalidate: 120 },
      }
    );

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.items)) {
        data.items.sort(compareQuestionsByRecency);
      }
      return data;
    }
  } catch (err) {
    console.error(`Error fetching questions for course ${courseId}:`, err);
  }
  return { items: [], total: 0 };
}

export async function fetchSemesters(): Promise<Semester[]> {
  try {
    const res = await fetch('https://ourdiu.com/api/v1/semesters', {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data) ? data : data.items || [];
    }
  } catch (err) {}
  return [
    { id: 20, name: 'Fall 26' },
    { id: 15, name: 'Summer 26' },
    { id: 12, name: 'Spring 26' },
    { id: 11, name: 'Fall 25' },
    { id: 9, name: 'Summer 25' },
    { id: 13, name: 'Spring 25' },
    { id: 10, name: 'Fall 24' },
    { id: 21, name: 'Summer 24' },
    { id: 1, name: 'Spring 24' },
    { id: 2, name: 'Fall 23' },
    { id: 3, name: 'Spring 23' },
    { id: 4, name: 'Fall 22' },
    { id: 5, name: 'Summer 22' },
    { id: 7, name: 'Spring 22' },
  ];
}

export async function fetchExamTypes(): Promise<ExamType[]> {
  try {
    const res = await fetch('https://ourdiu.com/api/v1/exam-types', {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data) ? data : data.items || [];
    }
  } catch (err) {}
  return [
    { id: 4, name: 'Midterm' },
    { id: 1, name: 'Final' },
    { id: 5, name: 'Quiz' },
    { id: 3, name: 'Lab Midterm' },
    { id: 2, name: 'Lab Final' },
  ];
}

export async function fetchFilteredQuestions(params: {
  departmentId?: number | null;
  examTypeId?: number | null;
  semesterId?: number | null;
  courseId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ items: QuestionSummary[]; total: number }> {
  try {
    const query = new URLSearchParams();
    if (params.departmentId) query.set('departmentId', String(params.departmentId));
    if (params.examTypeId) query.set('examTypeId', String(params.examTypeId));
    if (params.semesterId) query.set('semesterId', String(params.semesterId));
    if (params.courseId) query.set('courseId', String(params.courseId));
    query.set('page', String(params.page || 1));
    query.set('pageSize', String(params.pageSize || 30));

    const res = await fetch(`https://ourdiu.com/api/v1/questions?${query.toString()}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      next: { revalidate: 120 },
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.items)) {
        data.items.sort(compareQuestionsByRecency);
      }
      return data;
    }
  } catch (err) {
    console.error('Error fetching filtered questions:', err);
  }
  return { items: [], total: 0 };
}

export interface SuggestedQuestionsResult {
  matchedCourse: {
    id: number;
    name: string;
    departmentShortName: string;
    departmentName?: string;
    publishedCount: number;
  } | null;
  questions: QuestionSummary[];
}

let cachedAllQuestions: { items: QuestionSummary[]; timestamp: number } | null = null;
let allQuestionsPromise: Promise<QuestionSummary[]> | null = null;
const ALL_QUESTIONS_TTL = 15 * 60 * 1000;

/**
 * Fetches every published question paper across all pages of the upstream Question Bank API
 * so no question is ever missed in browse, department filtering, or search.
 */
export async function fetchAllQuestionBankQuestions(): Promise<QuestionSummary[]> {
  const now = Date.now();
  if (cachedAllQuestions && now - cachedAllQuestions.timestamp < ALL_QUESTIONS_TTL) {
    return cachedAllQuestions.items;
  }
  if (allQuestionsPromise) {
    return allQuestionsPromise;
  }

  allQuestionsPromise = (async () => {
    try {
      const firstRes = await fetch(
        'https://ourdiu.com/api/v1/questions?page=1&pageSize=100',
        {
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          cache: 'no-store',
        }
      );
      if (!firstRes.ok) {
        return cachedAllQuestions?.items || [];
      }
      const firstJson = await firstRes.json();
      const firstItems: QuestionSummary[] = Array.isArray(firstJson?.items)
        ? firstJson.items
        : [];
      const total = Number(firstJson?.total || firstItems.length);
      const pageSize = Number(firstJson?.pageSize || 100);
      const totalPages = Math.max(1, Math.min(100, Math.ceil(total / pageSize)));

      const allItems: QuestionSummary[] = [...firstItems];
      const remainingPages: number[] = [];
      for (let p = 2; p <= totalPages; p++) {
        remainingPages.push(p);
      }

      // Fetch remaining pages in parallel batches of 6
      for (let i = 0; i < remainingPages.length; i += 6) {
        const batch = remainingPages.slice(i, i + 6);
        const batchResults = await Promise.all(
          batch.map(async (p) => {
            try {
              const res = await fetch(
                `https://ourdiu.com/api/v1/questions?page=${p}&pageSize=100`,
                {
                  headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
                  cache: 'no-store',
                }
              );
              if (!res.ok) return [] as QuestionSummary[];
              const json = await res.json();
              return Array.isArray(json?.items) ? (json.items as QuestionSummary[]) : [];
            } catch {
              return [] as QuestionSummary[];
            }
          })
        );
        for (const items of batchResults) {
          allItems.push(...items);
        }
      }

      const seen = new Set<number>();
      const deduped: QuestionSummary[] = [];
      for (const q of allItems) {
        if (!q?.id || seen.has(q.id)) continue;
        seen.add(q.id);
        deduped.push(q);
      }
      deduped.sort(compareQuestionsByRecency);

      if (deduped.length > 0) {
        cachedAllQuestions = { items: deduped, timestamp: Date.now() };
      }
      return deduped;
    } catch (err) {
      console.error('Error fetching all question bank questions:', err);
      return cachedAllQuestions?.items || [];
    } finally {
      allQuestionsPromise = null;
    }
  })();

  return allQuestionsPromise;
}

/**
 * Intelligent Question Bank matching engine:
 * Finds sample exam questions that match a hand note's course code, title, and department.
 */
export async function findSuggestedQuestionsForNote(params: {
  department?: string;
  courseCode?: string;
  courseTitle?: string;
  title?: string;
}): Promise<SuggestedQuestionsResult> {
  try {
    const courses = await fetchCourseSearchIndex();
    if (!courses || courses.length === 0) {
      return { matchedCourse: null, questions: [] };
    }

    const dept = (params.department || '').trim().toUpperCase();
    const rawCode = (params.courseCode || '').trim();
    const rawTitle = (params.courseTitle || params.title || '').trim();

    // Normalizer to compare strings cleanly
    const normalize = (str: string) =>
      str
        .toLowerCase()
        .replace(/[\s\-_.]+/g, '')
        .replace(/iii\b/g, '3')
        .replace(/ii\b/g, '2')
        .replace(/i\b/g, '1')
        .replace(/one\b/g, '1')
        .replace(/two\b/g, '2');

    const cleanCode = normalize(rawCode);
    const cleanTitle = normalize(rawTitle);

    // Common course code mappings in DIU
    const codeKeywords: string[] = [];
    if (/mat|math/i.test(rawCode) || /math/i.test(rawTitle)) {
      if (/1|i\b/i.test(rawCode) || /1|i\b/i.test(rawTitle)) {
        codeKeywords.push('math 1', 'mathematics i', 'mathematics 1', 'calculus');
      } else if (/2|ii\b/i.test(rawCode) || /2|ii\b/i.test(rawTitle)) {
        codeKeywords.push('math 2', 'mathematics ii', 'mathematics 2');
      } else if (/3|iii\b/i.test(rawCode) || /3|iii\b/i.test(rawTitle)) {
        codeKeywords.push('math 3', 'differential', 'differential equation');
      } else {
        codeKeywords.push('mathematics', 'calculus');
      }
    }
    if (/swe111|cse111/i.test(cleanCode)) {
      codeKeywords.push('structured programming', 'programming');
    }
    if (/swe131|cse131/i.test(cleanCode)) {
      codeKeywords.push('discrete mathematics', 'discrete');
    }
    if (/swe211|cse211/i.test(cleanCode)) {
      codeKeywords.push('data structure', 'data structures');
    }
    if (/swe221|cse221/i.test(cleanCode) || /algo/i.test(cleanTitle)) {
      codeKeywords.push('algorithm', 'algorithms', 'algorithm design and analysis');
    }
    if (/phy/i.test(cleanCode) || /physic/i.test(cleanTitle)) {
      codeKeywords.push('physics', 'physics i', 'physics 1');
    }
    if (/eng/i.test(cleanCode) || /english/i.test(cleanTitle)) {
      codeKeywords.push('english', 'functional english', 'basic functional english');
    }

    // Scoring function for a course
    const scoreCourse = (c: Course): number => {
      let score = 0;
      const cDept = (c.departmentShortName || '').trim().toUpperCase();
      const cName = c.name.toLowerCase();
      const cNorm = normalize(c.name);
      const aliases = (c.aliases || []).map((a: string) => a.toLowerCase());

      const isSameDept = dept && cDept === dept;
      if (isSameDept) {
        score += 50; // High priority to same department
      }

      // Exact or substring match of normalized title
      if (cleanTitle && (cNorm.includes(cleanTitle) || cleanTitle.includes(cNorm))) {
        score += 60;
      }

      // Title words overlap
      const titleWords = rawTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2);

      for (const w of titleWords) {
        if (cName.includes(w)) score += 20;
      }

      // Keyword & Alias matches
      for (const kw of codeKeywords) {
        if (cName.includes(kw)) score += 35;
        if (aliases.some((a: string) => a.includes(kw) || kw.includes(a))) score += 40;
      }

      // Direct match in aliases (e.g. "ada", "algo", "dm", "math 1")
      if (rawCode && aliases.some((a: string) => a === rawCode.toLowerCase())) {
        score += 50;
      }

      // Bonus for courses with published questions
      if (c.publishedCount > 0) {
        score += Math.min(c.publishedCount, 15);
      }

      return score;
    };

    // Rank courses
    const scored = courses
      .map((c) => ({ course: c, score: scoreCourse(c) }))
      .filter((item) => item.score >= 35)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      return { matchedCourse: null, questions: [] };
    }

    const bestCourse = scored[0].course;
    const qData = await fetchCourseQuestions(bestCourse.id, 1, 30);

    return {
      matchedCourse: {
        id: bestCourse.id,
        name: bestCourse.name,
        departmentShortName: bestCourse.departmentShortName || dept,
        departmentName: bestCourse.departmentName,
        publishedCount: bestCourse.publishedCount,
      },
      questions: qData.items || [],
    };
  } catch (err) {
    console.error('Error finding suggested questions for note:', err);
    return { matchedCourse: null, questions: [] };
  }
}



