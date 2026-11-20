import { NextResponse } from "next/server";
import { sendCampaignEmail } from "@/lib/email";
import { renderCampaignHtml } from "@/lib/campaign-template";

export async function POST(request: Request) {
  try {
    const body = await request.json();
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
