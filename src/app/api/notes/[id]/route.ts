import { NextRequest, NextResponse } from 'next/server';
import {
  getRawNoteById,
  updateNoteInDb,
  deleteNoteFromDb,
  incrementViews,
  sanitizeNote,
  hashNotePassword,
} from '@/lib/notes';
import { deleteDriveFile } from '@/lib/drive';
import { verifyFirebaseIdToken, getAdminByUid } from '@/lib/server-admin';

export const runtime = 'nodejs';

async function verifyAdminRequest(req: NextRequest): Promise<boolean> {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) return false;

    const decoded = await verifyFirebaseIdToken(token);
    if (!decoded?.uid) return false;
    const adminRecord = await getAdminByUid(decoded.uid);
    return Boolean(adminRecord);
  } catch {
    return false;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing note ID' }, { status: 400 });
    }

    const note = await getRawNoteById(id);
    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    // Increment view count in background
    incrementViews(id).catch(console.error);

    return NextResponse.json({
      success: true,
      note: sanitizeNote(note),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await verifyAdminRequest(req);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized admin action' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const existing = await getRawNoteById(id);

    if (!existing) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    const updates: any = {};

    // 1. Password Protection Control
    if (typeof body.isPasswordProtected === 'boolean') {
      updates.isPasswordProtected = body.isPasswordProtected;
      if (body.isPasswordProtected && body.password) {
        updates.passwordHash = hashNotePassword(body.password);
      } else if (!body.isPasswordProtected) {
        updates.passwordHash = null;
      }
    } else if (body.password) {
      updates.isPasswordProtected = true;
      updates.passwordHash = hashNotePassword(body.password);
    }

    // 2. Download Control
    if (typeof body.allowDownload === 'boolean') {
      updates.allowDownload = body.allowDownload;
    }

    // 3. Status Control
    if (body.status && ['approved', 'pending', 'rejected'].includes(body.status)) {
      updates.status = body.status;
    }

    // 4. Metadata updates
    if (body.title) updates.title = body.title.trim();
    if (body.department) updates.department = body.department.trim().toUpperCase();
    if (body.courseCode) updates.courseCode = body.courseCode.trim().toUpperCase();

    await updateNoteInDb(id, updates);

    const updated = await getRawNoteById(id);
    return NextResponse.json({
      success: true,
      message: 'Note settings updated successfully',
      note: updated ? sanitizeNote(updated) : null,
    });
  } catch (err: any) {
    console.error('Failed to update note:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to update note' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await verifyAdminRequest(req);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized admin action' }, { status: 403 });
    }

    const { id } = await params;
    const note = await getRawNoteById(id);
    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    // 1. Delete from Google Drive
    if (note.driveFileId) {
      await deleteDriveFile(note.driveFileId);
    }

    // 2. Delete from Firebase RTDB
    await deleteNoteFromDb(id);

    return NextResponse.json({
      success: true,
      message: 'Note and file permanently deleted',
    });
  } catch (err: any) {
    console.error('Failed to delete note:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to delete note' },
      { status: 500 }
    );
  }
}
