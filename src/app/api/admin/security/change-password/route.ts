import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  getAdminAccessToken,
  resolveCredentials,
  rtdbDelete,
  rtdbGet,
  rtdbPatch,
  rtdbPut,
} from "@/lib/server-admin";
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

    const { oldPassword, newPassword, otp } = body || {};

    if (!oldPassword || typeof oldPassword !== "string" || !oldPassword.trim()) {
      return NextResponse.json({ error: "Current password is required." }, { status: 400 });
    }
    if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }
    if (oldPassword === newPassword) {
      return NextResponse.json(
        { error: "New password cannot be the same as your current password." },
        { status: 400 }
      );
    }

    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (apiKey) {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: oldPassword,
            returnSecureToken: true,
          }),
        }
      );

      if (!verifyRes.ok) {
        return NextResponse.json(
          { error: "Current password is incorrect. Please check and try again." },
          { status: 400 }
        );
      }
    }

    const cleanOtp = String(otp || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanOtp)) {
      return NextResponse.json(
        { error: "Please provide the valid 6-character verification code sent to your email." },
        { status: 400 }
      );
    }

    const emailKey = Buffer.from(email).toString("base64url");
    const otpPath = `admin_otps/${emailKey}`;
    const record = await rtdbGet(otpPath);

    if (!record) {
      return NextResponse.json(
        { error: "No pending verification code found. Please request a code first." },
        { status: 400 }
      );
    }

    if (Date.now() > (record.expiresAt || 0)) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    const salt = process.env.OTP_SECRET || "diusync_otp_secret_key_2026";
    const expectedHash = crypto.createHash("sha256").update(cleanOtp + salt).digest("hex");

    if (expectedHash !== record.otpHash) {
      const nextAttempts = (record.attempts || 0) + 1;
      const remaining = Math.max(0, (record.maxAttempts || 5) - nextAttempts);

      if (remaining === 0) {
        await rtdbDelete(otpPath);
        return NextResponse.json(
          { error: "Invalid code. Maximum attempts reached. Please request a new code." },
          { status: 400 }
        );
      }

      await rtdbPatch(otpPath, { attempts: nextAttempts });
      return NextResponse.json(
        { error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.` },
        { status: 400 }
      );
    }

    await rtdbDelete(otpPath);

    // Update Firebase Auth password via Identity Toolkit REST API
    const accessToken = await getAdminAccessToken();
    const projectId = resolveCredentials().projectId || "diusyncs";
    const updateRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/accounts:update`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          localId: uid,
          password: newPassword,
        }),
      }
    );
    if (!updateRes.ok) {
      const errText = await updateRes.text().catch(() => "");
      throw new Error(`Failed to update password (${updateRes.status}): ${errText}`);
    }

    await rtdbPut(`admin_security/${uid}/passwordUpdatedAt`, Date.now());

    return NextResponse.json({
      success: true,
      message: "Password changed successfully! Please use your new password next time you sign in.",
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/change-password:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to change password." },
      { status: 500 }
    );
  }
}
