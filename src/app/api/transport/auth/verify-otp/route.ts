import { NextRequest, NextResponse } from "next/server";
import { rtdbGet, rtdbPatch, rtdbDelete } from "@/lib/server-admin";
import { isDiuEmail, hashNotePassword } from "@/lib/notes";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const body = await req.json().catch(() => ({}));

    const email = (body.email || "").trim().toLowerCase();
    const otp = (body.otp || "").trim().toUpperCase();

    if (!email || !isDiuEmail(email)) {
      return NextResponse.json(
        { error: "A valid @diu.edu.bd student email is required." },
        { status: 400 }
      );
    }

    if (!otp || otp.length !== 6) {
      return NextResponse.json(
        { error: "Please enter the complete 6-character verification code." },
        { status: 400 }
      );
    }

    const rateCheck = checkRateLimit(`tr_verify_${clientIp}`, {
      limit: 12,
      windowMs: 10 * 60 * 1000,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const emailKey = Buffer.from(email).toString("hex");
    const otpPath = `transport_app_otps/${emailKey}`;
    const record = await rtdbGet(otpPath);

    if (!record) {
      return NextResponse.json(
        { error: "No active verification code found. Please request a new code." },
        { status: 400 }
      );
    }

    if (Date.now() > record.expiresAt) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        { error: "Verification code has expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        { error: "Maximum attempts exceeded. Please request a new code." },
        { status: 400 }
      );
    }

    const inputHash = hashNotePassword(otp);
    if (inputHash !== record.codeHash) {
      await rtdbPatch(otpPath, { attempts: (record.attempts || 0) + 1 });
      return NextResponse.json(
        { error: "Invalid verification code. Please check your inbox and try again." },
        { status: 400 }
      );
    }

    await rtdbDelete(otpPath);

    return NextResponse.json({
      success: true,
      email,
    });
  } catch (error) {
    console.error("Transport auth verify-otp error:", error);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
