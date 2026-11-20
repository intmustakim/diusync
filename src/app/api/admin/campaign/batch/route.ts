import { NextResponse } from "next/server";
import { sendCampaignEmail } from "@/lib/email";
import { renderCampaignHtml } from "@/lib/campaign-template";
import { adminDb } from "@/lib/firebase-admin";

function sanitizeEmailKey(email: string): string {
  return email.toLowerCase().trim().replace(/[.#$[\]]/g, "_");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      campaignId = "default_campaign",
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

    // Check already sent list in RTDB for this campaign
    let existingRecipientsSnap = null;
    if (adminDb) {
      try {
        existingRecipientsSnap = await adminDb.ref(`campaigns/${campaignId}/recipients`).once("value");
      } catch (e) {
        console.warn("RTDB recipients lookup warning:", e);
      }
    }
    const existingRecipients = existingRecipientsSnap?.val() || {};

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

        // Save status in Firebase RTDB
        if (adminDb) {
          try {
            await adminDb.ref(`campaigns/${campaignId}/recipients/${emailKey}`).set({
              email,
              status: "sent",
              sentAt: nowIso,
              messageId: sendResult.messageId || null,
            });
          } catch (dbErr) {
            console.error("Failed to write sent status to RTDB:", dbErr);
          }
        }
      } else {
        failedCount++;
        results.push({
          email,
          status: "failed",
          error: sendResult.error,
        });

        if (adminDb) {
          try {
            await adminDb.ref(`campaigns/${campaignId}/recipients/${emailKey}`).set({
              email,
              status: "failed",
              failedAt: nowIso,
              error: sendResult.error || "Delivery failed",
            });
          } catch (dbErr) {
            console.error("Failed to write failed status to RTDB:", dbErr);
          }
        }
      }

      // Small 120ms safety throttle between emails to prevent SMTP socket overload
      await sleep(120);
    }

    // Update campaign counters in RTDB
    if (adminDb) {
      try {
        const campRef = adminDb.ref(`campaigns/${campaignId}`);
        await campRef.child("lastActiveAt").set(new Date().toISOString());
        if (sentCount > 0) {
          await campRef.child("totalSent").transaction((curr = 0) => curr + sentCount);
        }
        if (failedCount > 0) {
          await campRef.child("totalFailed").transaction((curr = 0) => curr + failedCount);
        }
      } catch (e) {
        console.error("Failed to update campaign counters:", e);
      }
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
