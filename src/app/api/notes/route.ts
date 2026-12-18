import { NextRequest, NextResponse } from 'next/server';
import { uploadFileToDrive } from '@/lib/drive';
import {
  getNotesFromDb,
  saveNoteToDb,
  sanitizeNote,
  HandNote,
  NoteFileType,
  isDiuEmail,
  verifyUploadToken,
  validateFileMagicBytes,
  generateShortNoteId,
} from '@/lib/notes';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Max file size: 25MB
const MAX_FILE_SIZE = 25 * 1024 * 1024;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const department = searchParams.get('dept') || undefined;
    const courseCode = searchParams.get('course') || undefined;
    const search = searchParams.get('q') || undefined;

    const notes = await getNotesFromDb({
      department,
      courseCode,
      search,
    });

    return NextResponse.json(
      {
        success: true,
        count: notes.length,
        notes,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600' } }
    );
  } catch (err: any) {
    console.error('Failed to list notes:', err);
    const status = err?.code === 'ADMIN_UNAVAILABLE' ? 503 : 500;
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to fetch hand notes',
      },
      { status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

const RTDB_BASE = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  'https://diusyncs-default-rtdb.firebaseio.com'
).replace(/\/+$/, '');

async function isNotesUploadRateLimitEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${RTDB_BASE}/siteConfig/notesUploadRateLimitEnabled.json`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const val = await res.json();
      return val === true;
    }
  } catch {
    // Default to OFF if config fetch fails
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rateLimitEnabled = await isNotesUploadRateLimitEnabled();

    // 1. IP Rate Limiting (only when enabled in Admin Settings)
    if (rateLimitEnabled) {
      const rateCheck = checkRateLimit(`note_upload_ip_${clientIp}`, {
        limit: 5,
        windowMs: 60 * 60 * 1000,
      });
      if (!rateCheck.allowed) {
        return NextResponse.json(
          { error: 'Upload limit reached from this network. Please wait an hour before uploading again.' },
          { status: 429 }
        );
      }
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch (parseErr: any) {
      console.error('FormData parse error in route handler:', parseErr);
      return NextResponse.json(
        { error: 'File stream parse error. Please try uploading again.' },
        { status: 400 }
      );
    }

    // 2. Anti-bot honeypot check
    const honeypot = (formData.get('_hp_trap') as string || '').trim();
    if (honeypot) {
      console.warn(`[Anti-Bot] Honeypot triggered in note upload from IP: ${clientIp}`);
      return NextResponse.json(
        { error: 'Automated upload rejected.' },
        { status: 400 }
      );
    }

    // 3. DIU Student Email & Upload Authorization Token Verification
    const uploaderEmail = (formData.get('uploaderEmail') as string || '').trim().toLowerCase();
    const uploadToken = (formData.get('uploadToken') as string || '').trim();

    if (!uploaderEmail || !isDiuEmail(uploaderEmail)) {
      return NextResponse.json(
        { error: 'A valid verified DIU student email (@diu.edu.bd) is required to upload notes.' },
        { status: 400 }
      );
    }

    const isAuthorized = verifyUploadToken(uploaderEmail, uploadToken);
    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Email verification token has expired or is invalid. Please verify your student email with an OTP before uploading.' },
        { status: 403 }
      );
    }

    // 4. Rate Limiting per Student Email (only when enabled in Admin Settings)
    if (rateLimitEnabled) {
      const emailRateCheck = checkRateLimit(`note_upload_email_${uploaderEmail}`, {
        limit: 3,
        windowMs: 60 * 60 * 1000,
      });
      if (!emailRateCheck.allowed) {
        return NextResponse.json(
          { error: 'You have reached the maximum limit of 3 uploads per hour for your student account.' },
          { status: 429 }
        );
      }
    }

    const file = formData.get('file') as File | null;
    const title = (formData.get('title') as string || '').trim();
    const department = (formData.get('department') as string || 'SWE').trim().toUpperCase();
    const courseCode = (formData.get('courseCode') as string || '').trim().toUpperCase();
    const courseTitle = (formData.get('courseTitle') as string || '').trim();
    const semester = (formData.get('semester') as string || '').trim();
    const topic = (formData.get('topic') as string || '').trim();
    const description = (formData.get('description') as string || '').trim();
    const uploaderName = (formData.get('uploaderName') as string || 'DIU Student').trim();
    const uploaderStudentId = (formData.get('uploaderStudentId') as string || '').trim();

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Strict 25MB file limit
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds maximum allowed limit of 25MB' },
        { status: 400 }
      );
    }

    // 5. Determine file type from extension
    const originalName = file.name || 'document.pdf';
    const lowerName = originalName.toLowerCase();
    let fileType: NoteFileType = 'pdf';

    if (lowerName.endsWith('.pdf')) {
      fileType = 'pdf';
    } else if (lowerName.endsWith('.docx')) {
      fileType = 'docx';
    } else if (lowerName.endsWith('.doc')) {
      fileType = 'doc';
    } else {
      return NextResponse.json(
        { error: 'Only PDF (.pdf) and Word documents (.docx, .doc) are supported' },
        { status: 400 }
      );
    }

    // 6. Convert ArrayBuffer to Node.js Buffer and perform Deep Magic Bytes Inspection
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const magicCheck = validateFileMagicBytes(buffer, fileType);
    if (!magicCheck.valid) {
      return NextResponse.json(
        { error: magicCheck.error || 'Invalid or corrupted file content.' },
        { status: 400 }
      );
    }

    // 7. Upload verified clean file directly to Google Drive
    const driveResult = await uploadFileToDrive({
      buffer,
      fileName: originalName,
      mimeType: file.type || (fileType === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
    });

    // 8. Store metadata in Firebase RTDB
    const noteId = generateShortNoteId();
    const newNote: HandNote = {
      id: noteId,
      title,
      department,
      courseCode: courseCode || department,
      driveFileId: driveResult.fileId,
      fileName: driveResult.fileName,
      fileSize: driveResult.size,
      fileType,
      mimeType: driveResult.mimeType,
      uploaderName: uploaderName || 'DIU Student',
      uploaderEmail,
      createdAt: Date.now(),
      isPasswordProtected: false,
      allowDownload: true, // Default enabled, admin can toggle off
      status: 'approved',
      views: 0,
      downloads: 0,
    };

    if (courseTitle) newNote.courseTitle = courseTitle;
    if (semester) newNote.semester = semester;
    if (topic) newNote.topic = topic;
    if (description) newNote.description = description;
    if (uploaderStudentId) newNote.uploaderStudentId = uploaderStudentId;

    await saveNoteToDb(newNote);

    return NextResponse.json({
      success: true,
      message: 'File successfully verified, uploaded and saved',
      note: sanitizeNote(newNote),
    });
  } catch (err: any) {
    console.error('Error handling note upload:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to process note upload' },
      { status: 500 }
    );
  }
}
