import { NextResponse } from "next/server";
import { sendCampaignEmail } from "@/lib/email";
import { renderCampaignHtml } from "@/lib/campaign-template";
import { rtdbGet, rtdbIncrement, rtdbPut } from "@/lib/server-admin";
import { sanitizeDbKey, verifyAdminRequest } from "@/lib/server-auth";

function sanitizeEmailKey(email: string): string {
  return email.toLowerCase().trim().replace(/[.#$[\]/]/g, "_");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
      campaignId: rawCampaignId = "default_campaign",
      recipients = [],
      subject = "Fall 2026 Class & Exam Routine is Ready",
      senderName = "DIU Sync",
      headline = "Class & Exam\nRoutine is\nReady.",
      headlineHtml,
      tagText = "New Semester · Fall 2026",
      badgeText = "Official Update",
      greeting = "Hello DIUians,",
      preheader = "Routine tracker, question bank & campus directory — all in one portal.",
      content = "",
      sectionTitle = "What you can do right now",
      ctaText = "Open DIU Sync Portal",
      ctaUrl = "https://diusync.com",
      features = [],
    } = body;

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { error: "No recipients provided in this batch." },
        { status: 400 }
      );
    }

    const campaignId = sanitizeDbKey(String(rawCampaignId || "default_campaign")) || "default_campaign";

    // Limit batch size to 50 for safety
    const batchRecipients = recipients.slice(0, 50);
    const results: Array<{
      email: string;
      status: "sent" | "failed" | "skipped";
      error?: string;
      messageId?: string;
    }> = [];

    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    // Check already sent list in RTDB for this campaign via pure REST
    let existingRecipients: Record<string, any> = {};
    try {
      const snap = await rtdbGet(`campaigns/${campaignId}/recipients`);
      if (snap && typeof snap === "object") existingRecipients = snap;
    } catch (e) {
      console.warn("RTDB recipients lookup warning:", e);
    }

    for (const rawEmail of batchRecipients) {
      const email = (rawEmail || "").trim().toLowerCase();
      if (!email || !email.includes("@")) {
        results.push({ email, status: "skipped", error: "Invalid email address" });
        skippedCount++;
        continue;
      }

      const emailKey = sanitizeEmailKey(email);
      // DEDUPLICATION: If user already sent in this campaign, SKIP
      if (existingRecipients[emailKey] && existingRecipients[emailKey].status === "sent") {
        results.push({ email, status: "skipped", error: "Already sent in this campaign" });
        skippedCount++;
        continue;
      }

      // Render custom template for recipient
      const html = renderCampaignHtml({
        title: subject,
        headline,
        headlineHtml,
        tagText,
        badgeText,
        greeting,
        preheader,
        content: content || undefined,
        sectionTitle,
        ctaText,
        ctaUrl,
        features: Array.isArray(features) && features.length > 0 ? features : undefined,
        recipientEmail: email,
      });

      const sendResult = await sendCampaignEmail({
        to: email,
        subject,
        senderName,
        html,
      });

      const nowIso = new Date().toISOString();

      if (sendResult.success) {
        sentCount++;
        results.push({
          email,
          status: "sent",
          messageId: sendResult.messageId,
        });

        try {
          await rtdbPut(`campaigns/${campaignId}/recipients/${emailKey}`, {
            email,
            status: "sent",
            sentAt: nowIso,
            messageId: sendResult.messageId || null,
          });
        } catch (dbErr) {
          console.error("Failed to write sent status to RTDB:", dbErr);
        }
      } else {
        failedCount++;
        results.push({
          email,
          status: "failed",
          error: sendResult.error,
        });

        try {
          await rtdbPut(`campaigns/${campaignId}/recipients/${emailKey}`, {
            email,
            status: "failed",
            failedAt: nowIso,
            error: sendResult.error || "Delivery failed",
          });
        } catch (dbErr) {
          console.error("Failed to write failed status to RTDB:", dbErr);
        }
      }

      // Small 120ms safety throttle between emails to prevent SMTP socket overload
      await sleep(120);
    }

    // Update campaign counters in RTDB
    try {
      await rtdbPut(`campaigns/${campaignId}/lastActiveAt`, new Date().toISOString());
      if (sentCount > 0) {
        await rtdbIncrement(`campaigns/${campaignId}/totalSent`, sentCount);
      }
      if (failedCount > 0) {
        await rtdbIncrement(`campaigns/${campaignId}/totalFailed`, failedCount);
      }
    } catch (e) {
      console.error("Failed to update campaign counters:", e);
    }

    return NextResponse.json({
      success: true,
      processed: batchRecipients.length,
      sentCount,
      failedCount,
      skippedCount,
      results,
    });
  } catch (error: any) {
    console.error("Batch dispatch API error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process campaign batch" },
      { status: 500 }
    );
  }
}
