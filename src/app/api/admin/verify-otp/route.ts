import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  getAdminOtp,
  updateAdminOtp,
  deleteAdminOtp,
  createFirebaseCustomToken,
} from "@/lib/server-admin";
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

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { email, otp, actionOnly } = body;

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

    const cleanEmail = email.toLowerCase().trim();
    const record = await getAdminOtp(cleanEmail);

    if (!record || typeof record !== "object") {
      return NextResponse.json(
        { error: "No pending verification code found. Please request a new code." },
        { status: 400 }
      );
    }

    // 1. Check expiration (5 minutes)
    if (Date.now() > (record.expiresAt || 0)) {
      await deleteAdminOtp(cleanEmail);
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    // 2. Check maximum attempts (5 attempts limit)
    if ((record.attempts || 0) >= (record.maxAttempts || 5)) {
      await deleteAdminOtp(cleanEmail);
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
        await deleteAdminOtp(cleanEmail);
        return NextResponse.json(
          { error: "Invalid code. Maximum attempts reached. Please request a new code." },
          { status: 400 }
        );
      }

      await updateAdminOtp(cleanEmail, { attempts: nextAttempts });
      return NextResponse.json(
        { error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` },
        { status: 400 }
      );
    }

    // 4. Success! Delete used OTP to prevent replay attacks
    await deleteAdminOtp(cleanEmail);

    if (actionOnly) {
      return NextResponse.json({
        success: true,
        verified: true,
        uid: record.uid,
        action: record.action || "general",
      });
    }

    // 5. Generate Firebase Custom Auth Token for the authenticated admin
    const customToken = createFirebaseCustomToken(record.uid, {
      admin: true,
      authMethod: "email_otp",
    });

    // Send login alert email asynchronously
    const ip = getClientIpFromRequest(request);
    const userAgent = request.headers.get("user-agent") || "";
    void resolveLocation(request, ip)
      .then((loc) => {
        return sendLoginAlertEmail({
          to: record.email || cleanEmail,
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
