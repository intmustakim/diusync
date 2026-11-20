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

    const { oldPassword, newPassword, otp } = await request.json();

    if (!oldPassword || typeof oldPassword !== "string" || !oldPassword.trim()) {
      return NextResponse.json(
        { error: "Current password is required." },
        { status: 400 }
      );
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

    // Verify current password via Firebase Auth REST API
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

    // Verify OTP
    const emailKey = Buffer.from(email).toString("base64url");
    const otpRef = adminDb.ref(`admin_otps/${emailKey}`);
    const otpSnap = await otpRef.once("value");

    if (!otpSnap.exists()) {
      return NextResponse.json(
        { error: "No pending verification code found. Please request a code first." },
        { status: 400 }
      );
    }

    const record = otpSnap.val();

    if (Date.now() > (record.expiresAt || 0)) {
      await otpRef.remove();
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

    // OTP Verified! Consume it
    await otpRef.remove();

    // Update Firebase Auth password
    await adminAuth.updateUser(uid, {
      password: newPassword,
    });

    // Record audit in RTDB
    await adminDb.ref(`admin_security/${uid}/passwordUpdatedAt`).set(Date.now());

    return NextResponse.json({
      success: true,
      message: "Password changed successfully! Please use your new password next time you sign in.",
    });
  } catch (error: any) {
    console.error("Error in /api/admin/security/change-password:", error);
    return NextResponse.json(
      { error: error.message || "Failed to change password." },
      { status: 500 }
    );
  }
}
