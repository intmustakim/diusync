import { NextResponse } from "next/server";
import crypto from "crypto";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import {
  generateTotpSecret,
  getTotpUri,
  getTotpQrCodeDataUrl,
  verifyTotpCode,
} from "@/lib/totp";

// GET: Generate new TOTP configuration & QR Code
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.slice(7);
    if (!adminAuth || !adminDb) {
      return NextResponse.json({ error: "Firebase Admin not initialized" }, { status: 500 });
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || "";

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
      { error: error.message || "Failed to generate Authenticator setup." },
      { status: 500 }
    );
  }
}

// POST: Confirm and activate TOTP
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.slice(7);
    if (!adminAuth || !adminDb) {
      return NextResponse.json({ error: "Firebase Admin not initialized" }, { status: 500 });
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const uid = decoded.uid;
    const email = decoded.email?.toLowerCase().trim();

    if (!email) {
      return NextResponse.json({ error: "User email not found in token." }, { status: 400 });
    }

    const { secret, totpCode, emailOtp } = await request.json();

    if (!secret || !totpCode) {
      return NextResponse.json(
        { error: "Secret key and Authenticator code are required." },
        { status: 400 }
      );
    }

    // 1. Verify TOTP code from Authenticator app
    const isTotpValid = verifyTotpCode(secret, totpCode, 1);
    if (!isTotpValid) {
      return NextResponse.json(
        { error: "Invalid Authenticator code. Please check your app and time synchronization." },
        { status: 400 }
      );
    }

    // 2. Verify Email OTP code (must confirm via email for security)
    const cleanEmailOtp = String(emailOtp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanEmailOtp)) {
      return NextResponse.json(
        { error: "Please enter the 6-character verification code sent to your email." },
        { status: 400 }
      );
    }

    const emailKey = Buffer.from(email).toString("base64url");
    const otpRef = adminDb.ref(`admin_otps/${emailKey}`);
    const otpSnap = await otpRef.once("value");

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "No pending email verification code found. Please request a code first." },
        { status: 400 }
      );
    }

    const record = otpSnap.val();
    if (Date.now() > (record.expiresAt || 0)) {
      await otpRef.remove();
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

    // Both verified! Consume email OTP
    await otpRef.remove();

    // Save TOTP settings in RTDB
    await adminDb.ref(`admin_security/${uid}/totpEnabled`).set(true);
    await adminDb.ref(`admin_security/${uid}/totpSecret`).set(secret);
    await adminDb.ref(`admin_security/${uid}/totpConfiguredAt`).set(Date.now());

    return NextResponse.json({
      success: true,
      message: "Google Authenticator is now successfully connected and active!",
    });
  } catch (error: any) {
    console.error("Error in POST /api/admin/security/setup-totp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to complete Authenticator setup." },
      { status: 500 }
    );
  }
}
