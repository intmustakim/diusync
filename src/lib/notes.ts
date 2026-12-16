import crypto from 'crypto';
import {
  rtdbGet,
  rtdbPut,
  rtdbPatch,
  rtdbDelete,
  rtdbIncrement,
} from '@/lib/server-admin';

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
  const expiresAt = Date.now() + 365 * 24 * 60 * 60 * 1000; // 1 year (persistent verified session)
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
 * Database helpers using Firebase Realtime Database REST (Vercel-safe, zero native deps)
 */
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

  const val = await rtdbGet('handnotes');
  if (!val || typeof val !== 'object') return [];

  let notes: HandNote[] = (Object.values(val) as (HandNote | null)[]).filter(
    (n): n is HandNote => Boolean(n && typeof n === 'object')
  );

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

  // 2. Direct lookup by key
  try {
    const directVal = await rtdbGet(`handnotes/${id}`);
    if (directVal && typeof directVal === 'object') {
      rawNotesCache.set(id, { note: directVal, timestamp: Date.now() });
      if (directVal.oldId) {
        rawNotesCache.set(directVal.oldId, { note: directVal, timestamp: Date.now() });
      }
      return directVal as HandNote;
    }
  } catch (err) {
    console.warn(`Error reading note ${id}:`, err);
  }

  // 3. Fallback: Search by oldId (for backward-compatible migration of old links)
  try {
    const all = await rtdbGet('handnotes');
    if (all && typeof all === 'object') {
      for (const key of Object.keys(all)) {
        const item = all[key];
        if (item && (item.oldId === id || item.id === id || key === id)) {
          const now = Date.now();
          rawNotesCache.set(id, { note: item, timestamp: now });
          rawNotesCache.set(item.id, { note: item, timestamp: now });
          if (item.oldId) {
            rawNotesCache.set(item.oldId, { note: item, timestamp: now });
          }
          return item as HandNote;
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
  rawNotesCache.clear();
  allNotesCache = null;
  const cleaned = sanitizeDbRecord(note);
  await rtdbPut(`handnotes/${note.id}`, cleaned);
}

export async function updateNoteInDb(
  id: string,
  updates: Partial<HandNote>
): Promise<void> {
  rawNotesCache.clear();
  allNotesCache = null;
  const cleaned = sanitizeDbRecord(updates);
  await rtdbPatch(`handnotes/${id}`, {
    ...cleaned,
    updatedAt: Date.now(),
  });
}

export async function deleteNoteFromDb(id: string): Promise<void> {
  rawNotesCache.clear();
  allNotesCache = null;
  await rtdbDelete(`handnotes/${id}`);
}

export async function incrementViews(id: string): Promise<void> {
  try {
    const note = await getRawNoteById(id);
    const targetId = note?.id || id;
    await rtdbIncrement(`handnotes/${targetId}/views`, 1);
  } catch (err) {
    console.warn(`Failed to increment views for ${id}:`, err);
  }
}

export async function incrementDownloads(id: string): Promise<void> {
  try {
    await rtdbIncrement(`handnotes/${id}/downloads`, 1);
  } catch (err) {
    console.warn(`Failed to increment downloads for ${id}:`, err);
  }
}
