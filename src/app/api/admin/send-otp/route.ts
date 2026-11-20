import { NextResponse } from "next/server";
import crypto from "crypto";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { sendOtpEmail, generateAlphanumericOtp, getClientIpFromRequest } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  const visible = local.slice(0, 2);
  const maskedLocal = visible + "*".repeat(Math.max(2, local.length - 2));
  return `${maskedLocal}@${domain}`;
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIpFromRequest(request);

    // IP Rate Limiting: Max 5 OTP requests per 10 minutes per IP
    const rateCheck = checkRateLimit(`admin_send_otp_${clientIp}`, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many code requests from this network. Please wait 10 minutes." },
        { status: 429 }
      );
    }
    const { email, action, actionUrl } = await request.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin is not initialized." },
        { status: 500 }
      );
    }

    // 1. Verify user exists in Firebase Auth
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(cleanEmail);
    } catch {
      return NextResponse.json(
        { error: "No administrator found with this email." },
        { status: 404 }
      );
    }

    // 2. Verify user has admin rights in Realtime Database /admins/{uid}
    const adminSnap = await adminDb.ref(`admins/${userRecord.uid}`).once("value");
    if (!adminSnap.exists() || adminSnap.val() === false) {
      return NextResponse.json(
        { error: "Access denied. This email is not authorized for administrative access." },
        { status: 403 }
      );
    }

    // 3. Rate limiting / Cooldown check (60 seconds)
    const emailKey = Buffer.from(cleanEmail).toString("base64url");
    const otpRef = adminDb.ref(`admin_otps/${emailKey}`);
    const existingOtpSnap = await otpRef.once("value");

    if (existingOtpSnap.exists()) {
      const existing = existingOtpSnap.val();
      const elapsed = Date.now() - (existing.createdAt || 0);
      if (elapsed < 60000) {
        const remaining = Math.ceil((60000 - elapsed) / 1000);
        return NextResponse.json(
          { error: `Please wait ${remaining}s before requesting a new code.` },
          { status: 429 }
        );
      }
    }

    // 4. Generate 6-character alphanumeric OTP (uppercase letters + numbers)
    const otp = generateAlphanumericOtp(6);
    const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
    const otpHash = crypto.createHash("sha256").update(otp.toUpperCase() + salt).digest("hex");

    // 5. Store OTP record in Firebase Realtime Database with 5-minute expiration
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const actionLabel = action || "Administrative Access";

    await otpRef.set({
      otpHash,
      email: cleanEmail,
      uid: userRecord.uid,
      action: actionLabel,
      createdAt: Date.now(),
      expiresAt,
      attempts: 0,
      maxAttempts: 5,
    });

    // 6. Send the email asynchronously in background so response returns instantly (0ms delay for user)
    void sendOtpEmail({
      to: cleanEmail,
      otp,
      userName: userRecord.displayName || undefined,
      action: actionLabel,
      actionUrl,
    }).catch((err) => {
      console.error("Background OTP email sending error:", err);
    });

    return NextResponse.json({
      success: true,
      message: "Verification code sent to your email.",
      maskedEmail: maskEmail(cleanEmail),
      expiresInMinutes: 5,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/send-otp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate verification code." },
      { status: 500 }
    );
  }
}
