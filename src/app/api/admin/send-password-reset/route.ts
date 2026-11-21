import { NextResponse } from "next/server";
import { getAdminByEmail, generatePasswordResetLink } from "@/lib/server-admin";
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

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const { email } = body;

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // 2. Verify that the user is an authorized admin
    const adminRecord = await getAdminByEmail(cleanEmail);
    if (!adminRecord) {
      return NextResponse.json(
        { error: "Access denied. Only registered administrators can request a password reset." },
        { status: 403 }
      );
    }

    // 3. Generate secure Firebase password reset link via Identity Toolkit REST
    const resetLink = await generatePasswordResetLink(cleanEmail);

    // 4. Send email via custom DIUSync template
    const emailResult = await sendPasswordResetEmail({
      to: cleanEmail,
      resetLink,
      userName: adminRecord.displayName || undefined,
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
