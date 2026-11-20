import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { isDiuEmail, hashNotePassword } from "@/lib/notes";
import { generateAlphanumericOtp, sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const body = await req.json().catch(() => ({}));

    const email = (body.email || "").trim().toLowerCase();
    const honeypot = (body._hp_trap || "").trim();

    // 1. Anti-bot honeypot check
    if (honeypot) {
      console.warn(`[Anti-Bot] Honeypot triggered from IP: ${clientIp}`);
      return NextResponse.json(
        { error: "Bot activity detected. Request rejected." },
        { status: 400 }
      );
    }

    // 2. Validate DIU Student Institutional Email
    if (!email || !isDiuEmail(email)) {
      return NextResponse.json(
        {
          error:
            "Invalid email. You must provide an official DIU student email address ending with @diu.edu.bd",
        },
        { status: 400 }
      );
    }

    // 3. Strict rate limiting: Max 3 OTP requests per 10 minutes per IP and email
    const ipLimit = checkRateLimit(`note_otp_ip_${clientIp}`, {
      limit: 3,
      windowMs: 10 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many OTP requests from your network. Please wait a few minutes before trying again.",
        },
        { status: 429 }
      );
    }

    const emailLimit = checkRateLimit(`note_otp_email_${email}`, {
      limit: 3,
      windowMs: 10 * 60 * 1000,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many verification codes requested for this email. Please check your inbox or wait 10 minutes.",
        },
        { status: 429 }
      );
    }

    if (!adminDb) {
      return NextResponse.json(
        { error: "Authentication service temporarily unavailable." },
        { status: 500 }
      );
    }

    // 4. Generate 6-character clean OTP
    const otp = generateAlphanumericOtp(6);
    const codeHash = hashNotePassword(otp);
    const emailKey = Buffer.from(email).toString("hex");

    // 5. Store in Firebase RTDB with 10 minutes expiration
    await adminDb.ref(`note_upload_otps/${emailKey}`).set({
      codeHash,
      email,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
      createdAt: Date.now(),
    });

    // 6. Send official verification email via SMTP
    const emailResult = await sendOtpEmail({
      to: email,
      otp,
      action: "Hand Note Upload Verification",
    });

    if (!emailResult.success && !emailResult.simulated) {
      return NextResponse.json(
        { error: "Failed to deliver verification email. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `A 6-character verification code has been sent to ${email}.`,
      expiresIn: 600,
    });
  } catch (err: any) {
    console.error("Error in /api/notes/send-otp:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send verification code." },
      { status: 500 }
    );
  }
}
