import { NextResponse } from "next/server";
import crypto from "crypto";
import { rtdbDelete, rtdbGet, rtdbPut } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST with admin authorization." },
    { status: 405, headers: { Allow: "POST" } }
  );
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

    const cleanOtp = String(body?.otp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanOtp)) {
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
    const expectedHash = crypto.createHash("sha256").update(cleanOtp + salt).digest("hex");

    if (expectedHash !== record.otpHash) {
      return NextResponse.json(
        { error: "Invalid email verification code. Please check your email and try again." },
        { status: 400 }
      );
    }

    await rtdbDelete(otpPath);
    await rtdbPut(`admin_security/${uid}/totpEnabled`, false);
    await rtdbDelete(`admin_security/${uid}/totpSecret`);
    await rtdbPut(`admin_security/${uid}/updatedAt`, Date.now());

    return NextResponse.json({
      success: true,
      message: "Google Authenticator has been disabled for your account.",
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/disable-totp:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to disable Authenticator." },
      { status: 500 }
    );
  }
}
