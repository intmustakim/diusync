import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { sendPasswordResetEmail, getClientIpFromRequest } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const clientIp = getClientIpFromRequest(request);

    // 1. IP Rate Limiting: Max 3 password reset requests per 30 minutes
    const rateCheck = checkRateLimit(`pwd_reset_${clientIp}`, {
      limit: 3,
      windowMs: 30 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many password reset attempts from this IP. Please wait 30 minutes." },
        { status: 429 }
      );
    }

    const { email } = await request.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin is not initialized." },
        { status: 500 }
      );
    }

    // 2. Verify that the user exists in Firebase Auth
    let userRecord;
    try {
      userRecord = await adminAuth.getUserByEmail(cleanEmail);
    } catch (err: any) {
      if (err.code === "auth/user-not-found") {
        return NextResponse.json(
          { error: "No administrative account exists with this email address." },
          { status: 404 }
        );
      }
      throw err;
    }

    // 3. Verify admin authorization in database
    const adminSnap = await adminDb.ref(`admins/${userRecord.uid}`).once("value");
    if (!adminSnap.exists() || adminSnap.val() === false) {
      return NextResponse.json(
        { error: "Access denied. Only registered administrators can request a password reset." },
        { status: 403 }
      );
    }

    // 4. Generate secure Firebase password reset link with ActionCodeSettings
    const resetLink = await adminAuth.generatePasswordResetLink(cleanEmail, {
      url: `${process.env.NEXT_PUBLIC_APP_URL || "https://www.diusync.com"}/main/system`,
      handleCodeInApp: false,
    });

    // 5. Send email via custom DIUSync template
    const emailResult = await sendPasswordResetEmail({
      to: cleanEmail,
      resetLink,
      userName: userRecord.displayName || undefined,
      appName: "DIU Sync",
    });

    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || "Failed to deliver password reset email." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Password reset email sent successfully to ${cleanEmail}.`,
    });
  } catch (error: any) {
    console.error("Password reset error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process password reset request." },
      { status: 500 }
    );
  }
}
