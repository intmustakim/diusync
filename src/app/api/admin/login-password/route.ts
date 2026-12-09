import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  verifyAdminPassword,
  getAdminByUid,
  getAdminByEmail,
  rtdbGet,
  saveAdminOtp,
  createFirebaseCustomToken,
} from "@/lib/server-admin";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import {
  sendOtpEmail,
  generateAlphanumericOtp,
  sendLoginAlertEmail,
  getClientIpFromRequest,
  resolveLocation,
} from "@/lib/email";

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
    const ip = getClientIpFromRequest(request);

    // IP Rate Limiting: Max 5 failed login attempts per 15 minutes per IP
    const rateCheck = checkRateLimit(`admin_login_${ip}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    const rlHeaders = rateLimitHeaders(5, rateCheck.remaining, rateCheck.resetAt);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again after 15 minutes." },
        { status: 429, headers: rlHeaders }
      );
    }

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { email, password } = body;

    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { error: "Valid email and password are required." },
        { status: 400 }
      );
    }

    if (email.length > 100 || password.length > 128) {
      return NextResponse.json(
        { error: "Invalid credential length." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // 1. Verify password via Firebase Auth REST API
    const authResult = await verifyAdminPassword(cleanEmail, password);
    if (!authResult.ok) {
      const isTooMany = String(authResult.error || "").includes("TOO_MANY_ATTEMPTS");
      const status = isTooMany ? 429 : authResult.status;
      const headers = isTooMany
        ? { ...rlHeaders, "Retry-After": "900" }
        : rlHeaders;
      return NextResponse.json(
        { error: authResult.error },
        { status, headers }
      );
    }

    const { localId: uid, displayName } = authResult.data;

    // 2. Verify admin authorization in RTDB /admins/{uid} or by email
    let adminRecord = await getAdminByUid(uid);
    if (!adminRecord) {
      adminRecord = await getAdminByEmail(cleanEmail);
    }

    if (!adminRecord) {
      return NextResponse.json(
        { error: "Access denied. This account is not authorized for administrative access." },
        { status: 403 }
      );
    }

    // 3. Check Admin Security settings (default 2FA: enabled)
    const securityData = (await rtdbGet(`admin_security/${uid}`)) || {};

    // 2-Step verification is ON by default unless explicitly disabled
    const isEmail2FaEnabled = securityData.twoStepEmailEnabled !== false;
    const isTotpEnabled = !!securityData.totpEnabled;

    // If 2FA is active (default):
    if (isEmail2FaEnabled) {
      // Generate 6-character alphanumeric code
      const otp = generateAlphanumericOtp(6);
      const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
      const otpHash = crypto.createHash("sha256").update(otp.toUpperCase() + salt).digest("hex");

      const expiresAt = Date.now() + 5 * 60 * 1000;
      await saveAdminOtp(cleanEmail, {
        otpHash,
        email: cleanEmail,
        uid,
        action: "Administrative Password 2FA",
        createdAt: Date.now(),
        expiresAt,
        attempts: 0,
        maxAttempts: 5,
      });

      // Send 2FA code asynchronously in background
      void sendOtpEmail({
        to: cleanEmail,
        otp,
        userName: displayName || adminRecord.displayName || undefined,
        action: "Password Login 2FA Verification",
      }).catch((err) => {
        console.error("Background Password 2FA email sending error:", err);
      });

      return NextResponse.json({
        success: true,
        requires2FA: true,
        method: "email",
        hasTotp: isTotpEnabled,
        maskedEmail: maskEmail(cleanEmail),
        message: "Password verified. 6-character verification code sent to your email.",
      });
    }

    if (isTotpEnabled) {
      return NextResponse.json({
        success: true,
        requires2FA: true,
        method: "totp",
        maskedEmail: maskEmail(cleanEmail),
        message: "Password verified. Please enter your Google Authenticator code.",
      });
    }

    // If 2FA was explicitly disabled by admin, issue custom token directly
    const customToken = createFirebaseCustomToken(uid, {
      admin: true,
      authMethod: "password_direct",
    });

    // Send login alert email asynchronously
    const userAgent = request.headers.get("user-agent") || "";
    void resolveLocation(request, ip)
      .then((loc) => {
        return sendLoginAlertEmail({
          to: cleanEmail,
          ip,
          userAgent,
          location: loc,
          authMethod: "Password (Direct Sign-In)",
        });
      })
      .catch((err) => {
        console.error("Failed to send login alert email:", err);
      });

    return NextResponse.json({
      success: true,
      requires2FA: false,
      customToken,
    });
  } catch (error: any) {
    console.error("Error in /api/admin/login-password:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process login." },
      { status: 500 }
    );
  }
}
