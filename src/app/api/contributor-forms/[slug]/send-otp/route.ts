import { NextRequest, NextResponse } from "next/server";
import { rtdbGet, rtdbPut } from "@/lib/server-admin";
import { hashNotePassword } from "@/lib/notes";
import { generateAlphanumericOtp, sendContributorFormOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isDiuEmail, isValidFormSlug, normalizeFormSlug } from "@/lib/contributor-forms";
import type { ContributorForm } from "@/lib/types";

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
      _hp_trap?: string;
    };

    if ((body._hp_trap || "").trim()) {
      return NextResponse.json(
        { error: "Bot activity detected. Request rejected." },
        { status: 400 }
      );
    }

    const email = (body.email || "").trim().toLowerCase();
    if (!isDiuEmail(email)) {
      return NextResponse.json(
        { error: "Only DIU student email addresses (@diu.edu.bd) are allowed." },
        { status: 400 }
      );
    }

    // Verify form exists and is active
    const map = (await rtdbGet("contributorForms")) as Record<
      string,
      ContributorForm
    > | null;
    const form = map
      ? Object.values(map).find(
          (f) => f && normalizeFormSlug(f.slug || "") === slug
        )
      : null;

    if (!form) {
      return NextResponse.json({ error: "Form not found." }, { status: 404 });
    }
    if (form.status !== "active") {
      return NextResponse.json(
        { error: "This form is currently closed." },
        { status: 403 }
      );
    }

    // Rate limit per IP and per email (5 codes per 10 mins)
    const ipLimit = checkRateLimit(`cform_otp_ip_${clientIp}`, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many verification requests from your network. Please wait a few minutes.",
        },
        { status: 429 }
      );
    }

    const emailLimit = checkRateLimit(`cform_otp_email_${slug}_${email}`, {
      limit: 4,
      windowMs: 10 * 60 * 1000,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many codes sent to this email. Please check your inbox/spam or wait 10 minutes.",
        },
        { status: 429 }
      );
    }

    const otp = generateAlphanumericOtp(6);
    const codeHash = hashNotePassword(otp);
    const emailKey = Buffer.from(email).toString("hex");

    await rtdbPut(`contributor_form_otps/${slug}_${emailKey}`, {
      codeHash,
      email,
      slug,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
      createdAt: Date.now(),
    });

    const emailResult = await sendContributorFormOtpEmail({
      to: email,
      otp,
      formTitle: form.title,
    });

    const isProd = Boolean(process.env.VERCEL) || process.env.NODE_ENV === "production";
    if (!emailResult.success || (isProd && emailResult.simulated)) {
      return NextResponse.json(
        {
          error:
            emailResult.simulated
              ? "Email service (SMTP) is not configured on the live server."
              : "Failed to deliver verification email. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      simulated: Boolean(emailResult.simulated),
      message: `A 6-character verification code has been sent to ${email}.`,
      expiresIn: 600,
    });
  } catch (err: any) {
    console.error("Error in /api/contributor-forms/[slug]/send-otp:", err);
    return NextResponse.json(
      { error: err.message || "Failed to send verification code." },
      { status: 500 }
    );
  }
}
