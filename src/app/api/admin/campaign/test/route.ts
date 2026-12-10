import { NextResponse } from "next/server";
import { sendCampaignEmail } from "@/lib/email";
import { renderCampaignHtml } from "@/lib/campaign-template";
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
    let body: any = null;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
    const {
      to,
      title,
      subject,
      senderName,
      headline,
      headlineHtml,
      tagText,
      badgeText,
      greeting,
      preheader,
      content,
      sectionTitle,
      ctaText,
      ctaUrl,
      features,
    } = body;

    if (!to || typeof to !== "string" || !to.includes("@")) {
      return NextResponse.json(
        { error: "A valid recipient email address is required for test email." },
        { status: 400 }
      );
    }

    const html = renderCampaignHtml({
      title: title || subject || "Fall 2026 Class & Exam Routine is Ready",
      headline,
      headlineHtml,
      tagText,
      badgeText,
      greeting,
      preheader,
      content,
      sectionTitle,
      ctaText: ctaText || "Open DIU Sync Portal",
      ctaUrl: ctaUrl || "https://diusync.com",
      features: Array.isArray(features) && features.length > 0 ? features : undefined,
      recipientEmail: to.trim().toLowerCase(),
    });

    const result = await sendCampaignEmail({
      to: to.trim().toLowerCase(),
      subject: `[TEST] ${subject || headline || "Fall 2026 Class & Exam Routine is Ready"}`,
      senderName: senderName || "DIU Sync",
      html,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to send test email via SMTP." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      sentTo: to.trim().toLowerCase(),
    });
  } catch (error: any) {
    console.error("Test email API error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
