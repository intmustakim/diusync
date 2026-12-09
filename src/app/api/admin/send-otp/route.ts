import { NextResponse } from "next/server";
import crypto from "crypto";
import { getAdminByEmail, getAdminOtp, saveAdminOtp } from "@/lib/server-admin";
import { sendOtpEmail, generateAlphanumericOtp, getClientIpFromRequest } from "@/lib/email";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";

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
    const rlHeaders = rateLimitHeaders(5, rateCheck.remaining, rateCheck.resetAt);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many code requests from this network. Please wait 10 minutes." },
        { status: 429, headers: rlHeaders }
      );
    }

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { email, action, actionUrl } = body;

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // 1. Verify user has admin rights in Realtime Database /admins (never enumerate existence)
    const adminRecord = await getAdminByEmail(cleanEmail);
    const genericMsg =
      "If this email is registered as an administrator, a verification code has been sent.";
    if (!adminRecord) {
      return NextResponse.json(
        {
          success: true,
          message: genericMsg,
          maskedEmail: maskEmail(cleanEmail),
          expiresInMinutes: 5,
        },
        { status: 200, headers: rlHeaders }
      );
    }

    // 2. Rate limiting / Cooldown check (60 seconds)
    const existing = await getAdminOtp(cleanEmail);
    if (existing && typeof existing === "object") {
      const elapsed = Date.now() - (existing.createdAt || 0);
      if (elapsed < 60000) {
        const remaining = Math.ceil((60000 - elapsed) / 1000);
        return NextResponse.json(
          { error: `Please wait ${remaining}s before requesting a new code.` },
          { status: 429, headers: { ...rlHeaders, "Retry-After": String(remaining) } }
        );
      }
    }

    // 3. Generate 6-character alphanumeric OTP (uppercase letters + numbers)
    const otp = generateAlphanumericOtp(6);
    const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
    const otpHash = crypto.createHash("sha256").update(otp.toUpperCase() + salt).digest("hex");

    // 4. Store OTP record in Firebase Realtime Database with 5-minute expiration
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const actionLabel = action || "Administrative Access";

    await saveAdminOtp(cleanEmail, {
      otpHash,
      email: cleanEmail,
      uid: adminRecord.uid,
      action: actionLabel,
      createdAt: Date.now(),
      expiresAt,
      attempts: 0,
      maxAttempts: 5,
    });

    // 5. Send the email asynchronously in background
    void sendOtpEmail({
      to: cleanEmail,
      otp,
      userName: adminRecord.displayName || undefined,
      action: actionLabel,
      actionUrl,
    }).catch((err) => {
      console.error("Background OTP email sending error:", err);
    });

    return NextResponse.json(
      {
        success: true,
        message: genericMsg,
        maskedEmail: maskEmail(cleanEmail),
        expiresInMinutes: 5,
      },
      { headers: rlHeaders }
    );
  } catch (error: any) {
    console.error("Error in /api/admin/send-otp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate verification code." },
      { status: 500 }
    );
  }
}
