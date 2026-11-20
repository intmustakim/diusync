import { NextResponse } from "next/server";
import crypto from "crypto";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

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

    const adminSnap = await adminDb.ref(`admins/${uid}`).once("value");
    if (!adminSnap.exists() || adminSnap.val() === false) {
      return NextResponse.json({ error: "Forbidden: Not an admin" }, { status: 403 });
    }

    const { otp } = await request.json();

    const cleanOtp = String(otp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanOtp)) {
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
    const expectedHash = crypto.createHash("sha256").update(cleanOtp + salt).digest("hex");

    if (expectedHash !== record.otpHash) {
      return NextResponse.json(
        { error: "Invalid email verification code. Please check your email and try again." },
        { status: 400 }
      );
    }

    // OTP Verified! Consume it
    await otpRef.remove();

    // Disable TOTP
    await adminDb.ref(`admin_security/${uid}/totpEnabled`).set(false);
    await adminDb.ref(`admin_security/${uid}/totpSecret`).remove();
    await adminDb.ref(`admin_security/${uid}/updatedAt`).set(Date.now());

    return NextResponse.json({
      success: true,
      message: "Google Authenticator has been disabled for your account.",
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/disable-totp:", error);
    return NextResponse.json(
      { error: error.message || "Failed to disable Authenticator." },
      { status: 500 }
    );
  }
}
