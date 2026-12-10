import { NextResponse } from "next/server";
import crypto from "crypto";
import { rtdbDelete, rtdbGet, rtdbPut } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";
import {
  generateTotpSecret,
  getTotpUri,
  getTotpQrCodeDataUrl,
  verifyTotpCode,
} from "@/lib/totp";

export async function GET(request: Request) {
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) return authCheck.response;

  try {
    const email = authCheck.admin.email || "";
    const secret = generateTotpSecret(20);
    const uri = getTotpUri(email, secret);
    const qrCodeDataUrl = await getTotpQrCodeDataUrl(uri);

    return NextResponse.json({
      success: true,
      secret,
      uri,
      qrCodeDataUrl,
    });
  } catch (error: any) {
    console.error("Error in GET /api/admin/security/setup-totp:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate Authenticator setup." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) return authCheck.response;

  try {
    const uid = authCheck.admin.uid;
    const email = authCheck.admin.email?.toLowerCase().trim();
    if (!email) {
      return NextResponse.json({ error: "User email not found in token." }, { status: 400 });
    }

    let body: any = null;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { secret, totpCode, emailOtp } = body || {};
    if (!secret || !totpCode) {
      return NextResponse.json(
        { error: "Secret key and Authenticator code are required." },
        { status: 400 }
      );
    }

    const isTotpValid = verifyTotpCode(secret, totpCode, 1);
    if (!isTotpValid) {
      return NextResponse.json(
        { error: "Invalid Authenticator code. Please check your app and time synchronization." },
        { status: 400 }
      );
    }

    const cleanEmailOtp = String(emailOtp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanEmailOtp)) {
      return NextResponse.json(
        { error: "Please enter the 6-character verification code sent to your email." },
        { status: 400 }
      );
    }

    const emailKey = Buffer.from(email).toString("base64url");
    const otpPath = `admin_otps/${emailKey}`;
    const record = await rtdbGet(otpPath);

    if (!record) {
      return NextResponse.json(
        { error: "No pending email verification code found. Please request a code first." },
        { status: 400 }
      );
    }

    if (Date.now() > (record.expiresAt || 0)) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        { error: "Email verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
    const expectedHash = crypto.createHash("sha256").update(cleanEmailOtp + salt).digest("hex");

    if (expectedHash !== record.otpHash) {
      return NextResponse.json(
        { error: "Invalid email verification code. Please check your email and try again." },
        { status: 400 }
      );
    }

    await rtdbDelete(otpPath);
    await rtdbPut(`admin_security/${uid}/totpEnabled`, true);
    await rtdbPut(`admin_security/${uid}/totpSecret`, secret);
    await rtdbPut(`admin_security/${uid}/totpConfiguredAt`, Date.now());

    return NextResponse.json({
      success: true,
      message: "Google Authenticator is now successfully connected and active!",
    });
  } catch (error: any) {
    console.error("Error in POST /api/admin/security/setup-totp:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to complete Authenticator setup." },
      { status: 500 }
    );
  }
}
