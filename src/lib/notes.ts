import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { adminDb } from '@/lib/firebase-admin';

export type NoteFileType = 'pdf' | 'doc' | 'docx';

export interface HandNote {
  id: string; // e.g. "note_1730412345_abc12"
  title: string;
  department: string; // e.g. "SWE", "CSE", "EEE", etc.
  courseCode: string; // e.g. "SWE 111", "CSE 223"
  courseTitle?: string;
  semester?: string;
  topic?: string;
  description?: string;
  tags?: string[];
  driveFileId: string;
  fileName: string;
  fileSize: number;
  fileType: NoteFileType;
  mimeType: string;
  uploaderName: string;
  uploaderStudentId?: string;
  uploaderEmail?: string; // Verified DIU institutional email (@diu.edu.bd)
  createdAt: number;
  updatedAt?: number;
  isPasswordProtected: boolean;
  passwordHash?: string; // SHA-256 hashed password
  allowDownload: boolean; // Admin controlled: true/false (default true)
  status: 'approved' | 'pending' | 'rejected'; // default 'approved'
  views: number;
  downloads: number;
}

export type SafeHandNote = Omit<HandNote, 'passwordHash' | 'driveFileId'> & {
  hasPassword: boolean;
};

const SECRET_SALT = process.env.OTP_SECRET || 'diusync_notes_salt_key_2026';

/**
 * Generates a clean 8-character alphanumeric note ID (digits + letters)
 * E.g. '8k3m9p2w'
 */
export function generateShortNoteId(): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let id = '';
  const bytes = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) {
    id += chars[bytes[i] % chars.length];
  }
  return id;
}

/**
 * Validates if an email is a legitimate DIU student institutional email
 */
export function isDiuEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?diu\.edu\.bd$/.test(clean);
}

/**
 * Generates a cryptographically signed upload authorization token valid for 30 minutes
 */
export function signUploadToken(email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + 30 * 60 * 1000; // 30 minutes
  const payload = `${cleanEmail}:${expiresAt}`;
  const signature = crypto
    .createHmac('sha256', SECRET_SALT)
    .update(`upload_token:${payload}`)
    .digest('hex');
  return Buffer.from(`${payload}:${signature}`).toString('base64url');
}

/**
 * Verifies an upload authorization token
 */
export function verifyUploadToken(email: string, token: string): boolean {
  try {
    if (!token || !email) return false;
    const cleanEmail = email.trim().toLowerCase();
    const raw = Buffer.from(token, 'base64url').toString('utf8');
    const [tEmail, expStr, sig] = raw.split(':');
    if (tEmail !== cleanEmail) return false;

    const expiresAt = Number(expStr);
    if (!expiresAt || Date.now() > expiresAt) return false;

    const expectedSig = crypto
      .createHmac('sha256', SECRET_SALT)
      .update(`upload_token:${tEmail}:${expStr}`)
      .digest('hex');

    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

/**
 * Validates file buffer magic bytes to ensure genuine document format
 */
export function validateFileMagicBytes(
  buffer: Buffer,
  fileType: NoteFileType
): { valid: boolean; error?: string } {
  if (!buffer || buffer.length < 8) {
    return { valid: false, error: 'File is empty or too small to be a valid document.' };
  }

  // Check for dangerous executable signatures (MZ for Windows EXE/DLL, ELF for Linux)
  if (buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return { valid: false, error: 'Executable files (.exe, .dll) are strictly forbidden.' };
  }
  if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return { valid: false, error: 'Executable binary files are strictly forbidden.' };
  }

  if (fileType === 'pdf') {
    // PDF must start with %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
    const isPdf =
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46 &&
      buffer[4] === 0x2d;
    if (!isPdf) {
      return { valid: false, error: 'File header mismatch: File is not a genuine PDF document.' };
    }
  } else if (fileType === 'docx') {
    // DOCX is a zip archive, starts with PK\x03\x04 (0x50, 0x4B, 0x03, 0x04)
    const isDocx =
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!isDocx) {
      return { valid: false, error: 'File header mismatch: File is not a genuine Word DOCX document.' };
    }
  } else if (fileType === 'doc') {
    // DOC is an OLE compound file: 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1
    const isDoc =
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0;
    if (!isDoc) {
      return { valid: false, error: 'File header mismatch: File is not a genuine Word DOC document.' };
    }
  }

  return { valid: true };
}

/**
 * Creates SHA-256 hash of a password with salt
 */
export function hashNotePassword(password: string): string {
  return crypto
    .createHmac('sha256', SECRET_SALT)
    .update(password.trim())
    .digest('hex');
}

/**
 * Generates a signed view token valid for 2 hours once password is authenticated
 */
export function generateViewToken(noteId: string): string {
  const expiresAt = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
  const payload = `${noteId}:${expiresAt}`;
  const signature = crypto
    .createHmac('sha256', SECRET_SALT)
    .update(payload)
    .digest('hex');
  return Buffer.from(`${payload}:${signature}`).toString('base64url');
}

/**
 * Verifies a view token
 */
export function verifyViewToken(noteId: string, token: string): boolean {
  try {
    const raw = Buffer.from(token, 'base64url').toString('utf8');
    const [tNoteId, expStr, sig] = raw.split(':');
    if (tNoteId !== noteId) return false;

    const expiresAt = Number(expStr);
    if (!expiresAt || Date.now() > expiresAt) return false;

    const expectedSig = crypto
      .createHmac('sha256', SECRET_SALT)
      .update(`${tNoteId}:${expStr}`)
      .digest('hex');

    return sig === expectedSig;
  } catch {
    return false;
  }
}

/**
 * Sanitizes note for public clients (never exposes passwordHash or Google Drive fileId)
 */
export function sanitizeNote(note: HandNote): SafeHandNote {
  const { passwordHash, driveFileId, ...safe } = note;
  return {
    ...safe,
    hasPassword: Boolean(note.isPasswordProtected && note.passwordHash),
  };
}

// In-memory cache for ultra-low latency (< 0.1ms / 0ms) note lookups
const rawNotesCache = new Map<string, { note: HandNote; timestamp: number }>();
let allNotesCache: { notes: SafeHandNote[]; timestamp: number } | null = null;
const NOTES_CACHE_TTL = 45 * 1000; // 45 seconds

/**
 * Database helpers using Firebase Realtime Database
 */
async function readAdminPathWithTimeout(dbPath: string, timeoutMs = 8000) {
  if (!adminDb) {
    const err = new Error('Hand notes database service is currently unavailable.');
    (err as any).code = 'ADMIN_UNAVAILABLE';
    throw err;
  }
  return Promise.race([
    adminDb.ref(dbPath).once('value'),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timed out reading ${dbPath}`)), timeoutMs)
    ),
  ]);
}

export async function getNotesFromDb(filters?: {
  department?: string;
  courseCode?: string;
  search?: string;
  includeAll?: boolean;
}): Promise<SafeHandNote[]> {
  const isDefaultFetch =
    !filters?.department ||
    (filters.department === 'ALL' &&
      !filters?.courseCode &&
      !filters?.search &&
      !filters?.includeAll);

  if (isDefaultFetch && allNotesCache && Date.now() - allNotesCache.timestamp < NOTES_CACHE_TTL) {
    return allNotesCache.notes;
  }

  const snapshot = await readAdminPathWithTimeout('handnotes', 8000);
  const val = snapshot.val();
  if (!val) return [];

  let notes: HandNote[] = Object.values(val);

  // Prime rawNotesCache for all notes
  const now = Date.now();
  for (const n of notes) {
    if (n.id) {
      rawNotesCache.set(n.id, { note: n, timestamp: now });
      if ((n as any).oldId) {
        rawNotesCache.set((n as any).oldId, { note: n, timestamp: now });
      }
    }
  }

  // Filter approved unless admin specifies includeAll
  if (!filters?.includeAll) {
    notes = notes.filter((n) => n.status !== 'rejected');
  }

  // Department filter
  if (filters?.department && filters.department !== 'ALL') {
    const d = filters.department.trim().toLowerCase();
    notes = notes.filter((n) => n.department?.trim().toLowerCase() === d);
  }

  // Course Code filter
  if (filters?.courseCode && filters.courseCode !== 'ALL') {
    const c = filters.courseCode.trim().toLowerCase().replace(/\s+/g, '');
    notes = notes.filter((n) =>
      n.courseCode?.trim().toLowerCase().replace(/\s+/g, '').includes(c)
    );
  }

  // Search filter
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    notes = notes.filter(
      (n) =>
        n.title?.toLowerCase().includes(q) ||
        n.courseCode?.toLowerCase().includes(q) ||
        n.courseTitle?.toLowerCase().includes(q) ||
        n.topic?.toLowerCase().includes(q) ||
        n.uploaderName?.toLowerCase().includes(q)
    );
  }

  // Sort descending by createdAt
  notes.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const result = notes.map(sanitizeNote);
  if (isDefaultFetch) {
    allNotesCache = { notes: result, timestamp: Date.now() };
  }

  return result;
}

export async function getRawNoteById(rawId: string): Promise<HandNote | null> {
  if (!rawId) return null;
  // Clean id by stripping any file extension (.pdf, etc.) and spaces
  const id = rawId.replace(/\.[a-zA-Z0-9]+$/, '').trim();
  if (!id) return null;

  // 1. Check in-memory cache for 0ms lookup
  const cached = rawNotesCache.get(id);
  if (cached && Date.now() - cached.timestamp < NOTES_CACHE_TTL) {
    return cached.note;
  }

  if (!adminDb) return null;

  // 2. Direct lookup by key
  const snapshot = await readAdminPathWithTimeout(`handnotes/${id}`, 8000);
  const directVal = snapshot.val();
  if (directVal) {
    rawNotesCache.set(id, { note: directVal, timestamp: Date.now() });
    if (directVal.oldId) {
      rawNotesCache.set(directVal.oldId, { note: directVal, timestamp: Date.now() });
    }
    return directVal;
  }

  // 3. Fallback: Search by oldId (for backward-compatible migration of old links)
  try {
    const allSnap = await readAdminPathWithTimeout('handnotes', 8000);
    const all = allSnap.val();
    if (all) {
      for (const key of Object.keys(all)) {
        const item = all[key];
        if (item && (item.oldId === id || item.id === id || key === id)) {
          const now = Date.now();
          rawNotesCache.set(id, { note: item, timestamp: now });
          rawNotesCache.set(item.id, { note: item, timestamp: now });
          if (item.oldId) {
            rawNotesCache.set(item.oldId, { note: item, timestamp: now });
          }
          return item;
        }
      }
    }
  } catch (err) {
    console.warn('Error querying note by oldId:', err);
  }

  return null;
}

export async function getNoteById(id: string): Promise<SafeHandNote | null> {
  const note = await getRawNoteById(id);
  if (!note) return null;
  return sanitizeNote(note);
}

export function sanitizeDbRecord<T extends Record<string, any>>(obj: T): any {
  const clean: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean;
}

export async function saveNoteToDb(note: HandNote): Promise<void> {
  if (!adminDb) throw new Error('Firebase Admin DB not initialized.');
  rawNotesCache.clear();
  allNotesCache = null;
  const cleaned = sanitizeDbRecord(note);
  await adminDb.ref(`handnotes/${note.id}`).set(cleaned);
}

export async function updateNoteInDb(
  id: string,
  updates: Partial<HandNote>
): Promise<void> {
  if (!adminDb) throw new Error('Firebase Admin DB not initialized.');
  rawNotesCache.clear();
  allNotesCache = null;
  const cleaned = sanitizeDbRecord(updates);
  await adminDb.ref(`handnotes/${id}`).update({
    ...cleaned,
    updatedAt: Date.now(),
  });
}

export async function deleteNoteFromDb(id: string): Promise<void> {
  if (!adminDb) throw new Error('Firebase Admin DB not initialized.');
  rawNotesCache.clear();
  allNotesCache = null;
  await adminDb.ref(`handnotes/${id}`).remove();
}

export async function incrementViews(id: string): Promise<void> {
  if (!adminDb) return;
  try {
    const note = await getRawNoteById(id);
    const targetId = note?.id || id;
    const ref = adminDb.ref(`handnotes/${targetId}/views`);
    await ref.transaction((current) => (current || 0) + 1);
  } catch (err) {
    console.warn(`Failed to increment views for ${id}:`, err);
  }
}

export async function incrementDownloads(id: string): Promise<void> {
  if (!adminDb) return;
  try {
    const ref = adminDb.ref(`handnotes/${id}/downloads`);
    await ref.transaction((current) => (current || 0) + 1);
  } catch (err) {
    console.warn(`Failed to increment downloads for ${id}:`, err);
  }
}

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
 * Retrieves the cached whitened & watermarked note PDF from disk/memory or processes it on-demand.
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

  // 2. Persistent Disk Cache Check (< 1ms)
  const cacheDir = path.join(process.cwd(), '.cache', 'notes_pdf');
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

  // Write to disk cache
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
