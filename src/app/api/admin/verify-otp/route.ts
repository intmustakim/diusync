import { NextResponse } from "next/server";
import crypto from "crypto";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  sendLoginAlertEmail,
  getClientIpFromRequest,
  resolveLocation,
} from "@/lib/email";

export async function POST(request: Request) {
  try {
    const clientIp = getClientIpFromRequest(request);

    // IP Rate Limiting: Max 10 verify attempts per 10 minutes per IP
    const rateCheck = checkRateLimit(`admin_verify_otp_${clientIp}`, {
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts from this network. Please wait 10 minutes." },
        { status: 429 }
      );
    }
    const { email, otp, actionOnly } = await request.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanOtp = String(otp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanOtp)) {
      return NextResponse.json(
        { error: "Please enter a valid 6-character verification code." },
        { status: 400 }
      );
    }

    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin is not initialized." },
        { status: 500 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const emailKey = Buffer.from(cleanEmail).toString("base64url");
    const otpRef = adminDb.ref(`admin_otps/${emailKey}`);
    const otpSnap = await otpRef.once("value");

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "No pending verification code found. Please request a new code." },
        { status: 400 }
      );
    }

    const record = otpSnap.val();

    // 1. Check expiration (5 minutes)
    if (Date.now() > (record.expiresAt || 0)) {
      await otpRef.remove();
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    // 2. Check maximum attempts (5 attempts limit)
    if ((record.attempts || 0) >= (record.maxAttempts || 5)) {
      await otpRef.remove();
      return NextResponse.json(
        { error: "Too many failed attempts. For security, please request a new code." },
        { status: 429 }
      );
    }

    // 3. Verify OTP hash (case-insensitive uppercase match)
    const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
    const expectedHash = crypto.createHash("sha256").update(cleanOtp + salt).digest("hex");

    if (expectedHash !== record.otpHash) {
      const nextAttempts = (record.attempts || 0) + 1;
      const remaining = Math.max(0, (record.maxAttempts || 5) - nextAttempts);

      if (remaining === 0) {
        await otpRef.remove();
        return NextResponse.json(
          { error: "Invalid code. Maximum attempts reached. Please request a new code." },
          { status: 400 }
        );
      }

      await otpRef.update({ attempts: nextAttempts });
      return NextResponse.json(
        { error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` },
        { status: 400 }
      );
    }

    // 4. Success! Delete used OTP to prevent replay attacks
    await otpRef.remove();

    if (actionOnly) {
      return NextResponse.json({
        success: true,
        verified: true,
        uid: record.uid,
        action: record.action || "general",
      });
    }

    // 5. Generate Firebase Custom Auth Token for the authenticated admin
    const customToken = await adminAuth.createCustomToken(record.uid, {
      admin: true,
      authMethod: "email_otp",
    });

    // Send login alert email asynchronously
    const ip = getClientIpFromRequest(request);
    const userAgent = request.headers.get("user-agent") || "";
    void resolveLocation(request, ip)
      .then((loc) => {
        return sendLoginAlertEmail({
          to: record.email,
          ip,
          userAgent,
          location: loc,
          authMethod: "Two-Step Verification (Email Code)",
        });
      })
      .catch((err) => {
        console.error("Failed to send login alert email:", err);
      });

    return NextResponse.json({
      success: true,
      message: "Verification successful.",
      customToken,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/verify-otp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify code." },
      { status: 500 }
    );
  }
}
