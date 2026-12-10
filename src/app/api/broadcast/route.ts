import { NextResponse } from "next/server";
import { getAdminAccessToken, resolveCredentials, rtdbDelete, rtdbGet } from "@/lib/server-admin";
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
    let rawBody: any = null;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

    const { title, body, link, image, topic = "all_users" } = rawBody;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json({ error: "Title is required and must be text." }, { status: 400 });
    }
    if (!body || typeof body !== "string" || body.trim().length === 0) {
      return NextResponse.json({ error: "Body is required and must be text." }, { status: 400 });
    }
    if (title.length > 200) {
      return NextResponse.json({ error: "Title exceeds maximum length of 200 characters." }, { status: 400 });
    }
    if (body.length > 1500) {
      return NextResponse.json({ error: "Body exceeds maximum length of 1500 characters." }, { status: 400 });
    }

    let targetLink = "https://www.diusync.com";
    if (link && typeof link === "string") {
      const cleanLink = link.trim();
      if (cleanLink.startsWith("https://") || cleanLink.startsWith("http://") || cleanLink.startsWith("/")) {
        targetLink = cleanLink;
      }
    }

    const cleanTopic = String(topic).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 50) || "all_users";
    const accessToken = await getAdminAccessToken();
    const projectId = resolveCredentials().projectId || "diusyncs";

    const basePayload = {
      notification: {
        title: String(title),
        body: String(body),
        ...(image ? { image: String(image) } : {}),
      },
      data: {
        title: String(title),
        body: String(body),
        link: String(targetLink),
        url: String(targetLink),
        ...(image ? { image: String(image) } : {}),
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

    let topicResponse: any = null;
    try {
      const topicRes = await sendFcmV1(accessToken, projectId, {
        ...basePayload,
        topic: cleanTopic,
      });
      topicResponse = topicRes.data?.name || null;
    } catch (tErr) {
      console.error("[API/Broadcast] Topic broadcast error:", tErr);
    }

    let multicastDelivered = 0;
    try {
      const tokenEntries = (await rtdbGet("fcm_tokens")) || {};
      const allTokens: string[] = Object.values(tokenEntries)
        .map((entry: any) => entry?.token)
        .filter((t: any) => typeof t === "string" && t.length > 20);

      for (const t of allTokens.slice(0, 200)) {
        const res = await sendFcmV1(accessToken, projectId, { ...basePayload, token: t });
        if (res.ok) {
          multicastDelivered++;
        } else if (res.status === 404 || res.data?.error?.details?.some((d: any) => d?.errorCode === "UNREGISTERED")) {
          const badKey = Buffer.from(t).toString("base64url").slice(-40);
          await rtdbDelete(`fcm_tokens/${badKey}`).catch(() => {});
        }
      }
    } catch (tokenErr) {
      console.warn("[API/Broadcast] Multicast to direct tokens error:", tokenErr);
    }

    return NextResponse.json({
      success: true,
      messageId: topicResponse,
      directDeliveredCount: multicastDelivered,
    });
  } catch (error: any) {
    console.error("Broadcast error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
