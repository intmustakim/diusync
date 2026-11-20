import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { isDiuEmail, hashNotePassword, signUploadToken } from "@/lib/notes";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const body = await req.json().catch(() => ({}));

    const email = (body.email || "").trim().toLowerCase();
    const otp = (body.otp || "").trim().toUpperCase();

    if (!email || !isDiuEmail(email)) {
      return NextResponse.json(
        { error: "A valid @diu.edu.bd student email is required." },
        { status: 400 }
      );
    }

    if (!otp || otp.length !== 6) {
      return NextResponse.json(
        { error: "Please enter the complete 6-character verification code." },
        { status: 400 }
      );
    }

    // Rate limiting: Max 10 verify attempts per 10 minutes per IP
    const rateCheck = checkRateLimit(`note_verify_${clientIp}`, {
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { error: "Authentication service temporarily unavailable." },
        { status: 500 }
      );
    }

    const emailKey = Buffer.from(email).toString("hex");
    const ref = adminDb.ref(`note_upload_otps/${emailKey}`);
    const snapshot = await ref.once("value");
    const record = snapshot.val();

    if (!record) {
      return NextResponse.json(
        {
          error:
            "No active verification code found for this email. Please request a new code.",
        },
        { status: 400 }
      );
    }

    // Check expiration
    if (Date.now() > record.expiresAt) {
      await ref.remove();
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    // Check attempts
    if (record.attempts >= 5) {
      await ref.remove();
      return NextResponse.json(
        {
          error:
            "Maximum attempts exceeded. This verification code has been invalidated.",
        },
        { status: 400 }
      );
    }

    const inputHash = hashNotePassword(otp);
    if (inputHash !== record.codeHash) {
      await ref.update({ attempts: (record.attempts || 0) + 1 });
      return NextResponse.json(
        {
          error: `Incorrect verification code. ${
            4 - (record.attempts || 0)
          } attempts remaining.`,
        },
        { status: 400 }
      );
    }

    // Code is valid! Consume it and generate signed upload authorization token (valid 30 mins)
    await ref.remove();
    const uploadToken = signUploadToken(email);

    return NextResponse.json({
      success: true,
      message: "Student email successfully verified!",
      uploadToken,
      verifiedEmail: email,
    });
  } catch (err: any) {
    console.error("Error in /api/notes/verify-otp:", err);
    return NextResponse.json(
      { error: err.message || "Failed to verify code." },
      { status: 500 }
    );
  }
}
