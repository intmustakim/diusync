import { NextRequest, NextResponse } from 'next/server';
import {
  getRawNoteById,
  hashNotePassword,
  generateViewToken,
} from '@/lib/notes';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing note ID' }, { status: 400 });
    }

    // Rate limiting: 15 password attempts per 5 minutes per IP
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`note_pw_${id}_${clientIp}`, {
      limit: 15,
      windowMs: 5 * 60 * 1000,
    });

    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: 'Too many password attempts. Please try again after 5 minutes.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const password = (body.password || '').trim();

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const note = await getRawNoteById(id);
    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    if (!note.isPasswordProtected || !note.passwordHash) {
      // Not protected, issue token immediately
      const token = generateViewToken(id);
      return NextResponse.json({ success: true, token });
    }

    const hashedInput = hashNotePassword(password);
    if (hashedInput !== note.passwordHash) {
      return NextResponse.json(
        { error: 'Incorrect password. Please verify and try again.' },
        { status: 401 }
      );
    }

    // Password verified! Generate token valid for 2 hours
    const token = generateViewToken(id);
    return NextResponse.json({
      success: true,
      message: 'Access granted',
      token,
      viewToken: token,
    });
  } catch (err: any) {
    console.error('Password verification error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
