import { NextRequest, NextResponse } from "next/server";
import { rtdbPut } from "@/lib/server-admin";
import { isDiuEmail, hashNotePassword } from "@/lib/notes";
import { generateAlphanumericOtp, sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const body = await req.json().catch(() => ({}));
    const email = (body.email || "").trim().toLowerCase();

    if (!email || !isDiuEmail(email)) {
      return NextResponse.json(
        {
          error:
            "Invalid email. Please enter your official DIU student email (@diu.edu.bd).",
        },
        { status: 400 }
      );
    }

    const ipLimit = checkRateLimit(`tr_otp_ip_${clientIp}`, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const emailLimit = checkRateLimit(`tr_otp_email_${email}`, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many verification codes sent to this email. Wait a few minutes." },
        { status: 429 }
      );
    }

    const otp = generateAlphanumericOtp(6);
    const codeHash = hashNotePassword(otp);
    const emailKey = Buffer.from(email).toString("hex");

    await rtdbPut(`transport_app_otps/${emailKey}`, {
      codeHash,
      email,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
      createdAt: Date.now(),
    });

    const emailResult = await sendOtpEmail({
      to: email,
      otp,
      action: "DIUSync Bus Tracker App Login",
    });

    if (!emailResult.success && !emailResult.simulated) {
      return NextResponse.json(
        { error: "Failed to deliver verification email. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Verification code has been sent to your DIU email.",
    });
  } catch (error) {
    console.error("Transport auth send-otp error:", error);
    return NextResponse.json(
      { error: "Unable to send verification code right now." },
      { status: 500 }
    );
  }
}
