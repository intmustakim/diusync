import { NextRequest, NextResponse } from "next/server";
import { rtdbDelete, rtdbGet, rtdbPatch } from "@/lib/server-admin";
import { hashNotePassword, signUploadToken } from "@/lib/notes";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDiuEmail, isValidFormSlug, normalizeFormSlug } from "@/lib/contributor-forms";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug: rawSlug } = await context.params;
    const slug = normalizeFormSlug(rawSlug);
    if (!isValidFormSlug(slug)) {
      return NextResponse.json({ error: "Invalid form link." }, { status: 400 });
    }

    const clientIp = getClientIp(req);
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      otp?: string;
    };

    const email = (body.email || "").trim().toLowerCase();
    const otp = (body.otp || "").trim().toUpperCase();

    if (!isDiuEmail(email)) {
      return NextResponse.json(
        { error: "Only DIU student email addresses (@diu.edu.bd) are allowed." },
        { status: 400 }
      );
    }

    if (!otp || otp.length !== 6) {
      return NextResponse.json(
        { error: "Please enter the complete 6-character verification code." },
        { status: 400 }
      );
    }

    const rateCheck = checkRateLimit(`cform_verify_${clientIp}`, {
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
    const otpPath = `contributor_form_otps/${slug}_${emailKey}`;
    const record = (await rtdbGet(otpPath)) as {
      codeHash: string;
      expiresAt: number;
      attempts?: number;
    } | null;

    if (!record) {
      return NextResponse.json(
        {
          error:
            "No active verification code found for this email. Please request a new code.",
        },
        { status: 400 }
      );
    }

    if (Date.now() > record.expiresAt) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        { error: "Verification code expired. Please request a new code." },
        { status: 400 }
      );
    }

    const attempts = record.attempts || 0;
    if (attempts >= 5) {
      await rtdbDelete(otpPath);
      return NextResponse.json(
        {
          error:
            "Maximum verification attempts exceeded. Please request a new code.",
        },
        { status: 400 }
      );
    }

    const inputHash = hashNotePassword(otp);
    if (inputHash !== record.codeHash) {
      await rtdbPatch(otpPath, { attempts: attempts + 1 });
      return NextResponse.json(
        {
          error: `Incorrect verification code. ${4 - attempts} attempts remaining.`,
        },
        { status: 400 }
      );
    }

    await rtdbDelete(otpPath);
    const verifiedToken = signUploadToken(email);

    return NextResponse.json({
      success: true,
      message: "Email address verified successfully!",
      verifiedToken,
      verifiedEmail: email,
    });
  } catch (err: any) {
    console.error("Error in /api/contributor-forms/[slug]/verify-otp:", err);
    return NextResponse.json(
      { error: err.message || "Failed to verify code." },
      { status: 500 }
    );
  }
}
