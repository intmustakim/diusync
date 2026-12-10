import { NextResponse } from "next/server";
import { getAdminAccessToken, resolveCredentials, rtdbGet } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST with admin authorization." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

async function sendFcmV1(accessToken: string, projectId: string, message: Record<string, any>) {
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(8000),
    }
  );
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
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

    const { title, description, link, topic = "all_users", token } = body;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json({ error: "Title is required and must be text." }, { status: 400 });
    }
    if (title.length > 200) {
      return NextResponse.json({ error: "Title exceeds maximum length of 200 characters." }, { status: 400 });
    }

    const targetLink =
      typeof link === "string" && (link.startsWith("http") || link.startsWith("/"))
        ? link
        : "https://www.diusync.com/academic";
    const bodyText = typeof description === "string" ? description.slice(0, 1500) : "New update available";

    const accessToken = await getAdminAccessToken();
    const projectId = resolveCredentials().projectId || "diusyncs";

    const basePayload = {
      notification: {
        title: String(title),
        body: bodyText,
      },
      data: {
        title: String(title),
        body: String(bodyText),
        link: String(targetLink),
        url: String(targetLink),
      },
      webpush: {
        headers: { Urgency: "high" },
        fcm_options: { link: targetLink },
        notification: {
          icon: "/icon-192x192.png",
          badge: "/icon-192x192.png",
          requireInteraction: true,
        },
      },
    };

    if (token && typeof token === "string") {
      const res = await sendFcmV1(accessToken, projectId, { ...basePayload, token });
      return NextResponse.json({
        success: res.ok,
        messageId: res.data?.name || null,
        mode: "direct_token",
      });
    }

    const cleanTopic = String(topic).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 50) || "all_users";
    const topicRes = await sendFcmV1(accessToken, projectId, { ...basePayload, topic: cleanTopic });

    let directCount = 0;
    if (cleanTopic === "all_users") {
      try {
        const entries = (await rtdbGet("fcm_tokens")) || {};
        const allTokens: string[] = Object.values(entries)
          .map((e: any) => e?.token)
          .filter((t: any) => typeof t === "string" && t.length > 20);

        for (const t of allTokens.slice(0, 200)) {
          const r = await sendFcmV1(accessToken, projectId, { ...basePayload, token: t });
          if (r.ok) directCount++;
        }
      } catch (mErr) {
        console.warn("[API/FCM/Send] Multicast error:", mErr);
      }
    }

    return NextResponse.json({
      success: true,
      messageId: topicRes.data?.name || null,
      mode: "topic_and_multicast",
      directDeliveredCount: directCount,
    });
  } catch (error: any) {
    console.error("[API/FCM/Send] Error sending message:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
