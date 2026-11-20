import { google } from 'googleapis';
import { Readable } from 'stream';

/**
 * Google Drive API Client Service for DIUSync
 * Connects via Service Account to manage student hand notes and academic documents.
 */

function getDriveClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  // 1. Prefer OAuth 2.0 User Credentials (uses your 15GB Gmail storage quota with 0 quota errors)
  if (clientId && clientSecret && refreshToken) {
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    return google.drive({ version: 'v3', auth: oauth2Client });
  }

  // 2. Fallback to Service Account
  const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccountStr) {
    throw new Error('Google Drive credentials (OAuth or Service Account) are missing.');
  }

  const sa = JSON.parse(serviceAccountStr);
  const privateKey = sa.private_key ? sa.private_key.replace(/\\n/g, '\n') : '';

  const auth = new google.auth.JWT({
    email: sa.client_email,
    key: privateKey,
    scopes: [
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/drive.file',
    ],
  });

  return google.drive({ version: 'v3', auth });
}

export function getDriveFolderId(): string {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) {
    throw new Error('GOOGLE_DRIVE_FOLDER_ID environment variable is missing.');
  }
  return folderId;
}

export interface UploadDriveFileResult {
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
  webViewLink?: string;
  webContentLink?: string;
}

/**
 * Uploads a file buffer directly to the shared Google Drive folder.
 * Enforces copyRequiresWriterPermission to prevent unauthorized downloads on the Google Drive level.
 */
export async function uploadFileToDrive({
  buffer,
  fileName,
  mimeType,
  folderId = getDriveFolderId(),
}: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folderId?: string;
}): Promise<UploadDriveFileResult> {
  const drive = getDriveClient();

  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);

  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
      copyRequiresWriterPermission: true, // Blocks viewer download/print/copy on Google Drive side
      description: 'Uploaded via DIUSync Hand Notes',
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: 'id, name, mimeType, size, webViewLink, webContentLink',
    supportsAllDrives: true,
  });

  const file = response.data;
  if (!file.id) {
    throw new Error('Failed to retrieve file ID from Google Drive upload.');
  }

  return {
    fileId: file.id,
    fileName: file.name || fileName,
    mimeType: file.mimeType || mimeType,
    size: Number(file.size || buffer.length),
    webViewLink: file.webViewLink || undefined,
    webContentLink: file.webContentLink || undefined,
  };
}

/**
 * Retrieves file metadata from Google Drive
 */
export async function getDriveFileMetadata(fileId: string) {
  const drive = getDriveClient();
  const res = await drive.files.get({
    fileId,
    fields: 'id, name, mimeType, size, copyRequiresWriterPermission',
    supportsAllDrives: true,
  });
  return res.data;
}

interface CachedDriveFile {
  buffer: Buffer;
  mimeType: string;
  size: number;
  cachedAt: number;
}

// In-memory cache for ultra-fast (sub-millisecond / 0ms) document streaming
const driveBufferCache = new Map<string, CachedDriveFile>();
const MAX_CACHE_ENTRIES = 20; // Keep up to 20 recent documents in RAM
const MAX_CACHEABLE_FILE_SIZE = 35 * 1024 * 1024; // 35 MB

/**
 * Pre-warms a Google Drive file into server RAM ahead of time.
 * When the user opens the note, the document loads in 0ms directly from memory.
 */
export async function prewarmDriveFile(fileId: string): Promise<boolean> {
  if (!fileId || driveBufferCache.has(fileId)) return true;
  try {
    const drive = getDriveClient();
    const res = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' }
    );
    const buffer = Buffer.from(res.data as ArrayBuffer);
    const mimeType = (res.headers['content-type'] as string) || 'application/pdf';
    const size = buffer.length;

    if (size <= MAX_CACHEABLE_FILE_SIZE) {
      if (driveBufferCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = driveBufferCache.keys().next().value;
        if (oldest) driveBufferCache.delete(oldest);
      }
      driveBufferCache.set(fileId, {
        buffer,
        mimeType,
        size,
        cachedAt: Date.now(),
      });
      return true;
    }
  } catch (err) {
    console.warn(`Failed to prewarm Drive file ${fileId}:`, err);
  }
  return false;
}

/**
 * Retrieves a fast readable stream of the file content from Google Drive.
 * Serves directly from server RAM cache (0ms) when available, or fetches and caches for subsequent requests.
 */
export async function getDriveFileStream(
  fileId: string,
  range?: string | null
): Promise<{
  stream: Readable;
  mimeType: string;
  size?: number;
  contentRange?: string;
  status: number;
}> {
  // 1. Check in-memory RAM cache for 0ms latency delivery
  const cached = driveBufferCache.get(fileId);
  if (cached) {
    if (range) {
      const match = range.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : cached.size - 1;
        const clampedEnd = Math.min(end, cached.size - 1);
        const chunkSize = clampedEnd - start + 1;
        return {
          stream: Readable.from(cached.buffer.subarray(start, clampedEnd + 1)),
          mimeType: cached.mimeType,
          size: chunkSize,
          contentRange: `bytes ${start}-${clampedEnd}/${cached.size}`,
          status: 206,
        };
      }
    }

    return {
      stream: Readable.from(cached.buffer),
      mimeType: cached.mimeType,
      size: cached.size,
      status: 200,
    };
  }

  // 2. Fetch from Google Drive API
  const drive = getDriveClient();

  try {
    const res = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' }
    );

    const buffer = Buffer.from(res.data as ArrayBuffer);
    const mimeType = (res.headers['content-type'] as string) || 'application/pdf';
    const size = buffer.length;

    if (size <= MAX_CACHEABLE_FILE_SIZE) {
      if (driveBufferCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = driveBufferCache.keys().next().value;
        if (oldest) driveBufferCache.delete(oldest);
      }
      driveBufferCache.set(fileId, {
        buffer,
        mimeType,
        size,
        cachedAt: Date.now(),
      });
    }

    if (range) {
      const match = range.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : size - 1;
        const clampedEnd = Math.min(end, size - 1);
        const chunkSize = clampedEnd - start + 1;
        return {
          stream: Readable.from(buffer.subarray(start, clampedEnd + 1)),
          mimeType,
          size: chunkSize,
          contentRange: `bytes ${start}-${clampedEnd}/${size}`,
          status: 206,
        };
      }
    }

    return {
      stream: Readable.from(buffer),
      mimeType,
      size,
      status: 200,
    };
  } catch (bufferErr) {
    console.warn(`Buffer fetch failed for ${fileId}, falling back to stream:`, bufferErr);
    const requestOptions: any = { responseType: 'stream' };
    if (range) requestOptions.headers = { Range: range };

    const response = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      requestOptions
    );

    const mimeType = (response.headers['content-type'] as string) || 'application/pdf';
    const size = response.headers['content-length']
      ? Number(response.headers['content-length'])
      : undefined;
    const contentRange = (response.headers['content-range'] as string) || undefined;

    return {
      stream: response.data as unknown as Readable,
      mimeType,
      size,
      contentRange,
      status: response.status || 200,
    };
  }
}

/**
 * Deletes a file from Google Drive permanently or sends it to trash
 */
export async function deleteDriveFile(fileId: string): Promise<boolean> {
  try {
    driveBufferCache.delete(fileId);
    const drive = getDriveClient();
    await drive.files.delete({
      fileId,
      supportsAllDrives: true,
    });
    return true;
  } catch (err) {
    console.error(`Failed to delete Drive file ${fileId}:`, err);
    return false;
  }
}
