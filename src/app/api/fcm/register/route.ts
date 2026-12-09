import { NextResponse } from "next/server";
import { rtdbPut } from "@/lib/server-admin";

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST with a valid FCM token." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function POST(request: Request) {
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

    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!token || token.length < 10) {
      return NextResponse.json({ error: "Token is required." }, { status: 400 });
    }

    const topics = body.topics === undefined ? ["all_users"] : body.topics;
    if (
      !Array.isArray(topics) ||
      topics.length === 0 ||
      topics.some((t) => typeof t !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(t))
    ) {
      return NextResponse.json({ error: "Invalid topics array." }, { status: 400 });
    }

    // 1. Try topic subscription if Firebase Admin Messaging is available
    const results: Array<{ topic: string; status: string; error?: string }> = [];
    try {
      const { adminMessaging } = await import("@/lib/firebase-admin");
      if (adminMessaging) {
        for (const topic of topics) {
          try {
            const response = await adminMessaging.subscribeToTopic([token], topic);
            if (response.failureCount > 0) {
              results.push({ topic, status: "failed", error: response.errors[0]?.error?.message });
            } else {
              results.push({ topic, status: "success" });
            }
          } catch (topicError: any) {
            results.push({ topic, status: "failed", error: topicError?.message });
          }
        }
      }
    } catch {
      // Topic subscription skipped if Admin SDK unavailable in serverless environment
    }

    // 2. Save active token in Firebase Realtime Database via pure REST
    const tokenKey = Buffer.from(token).toString("base64url").slice(-40);
    await rtdbPut(`fcm_tokens/${tokenKey}`, {
      token,
      topics,
      updatedAt: Date.now(),
      userAgent: request.headers.get("user-agent") || "Unknown",
    });

    return NextResponse.json({
      success: true,
      message: "Subscribed to topics and stored token",
      results,
    });
  } catch (error: any) {
    console.error("[API/Subscribe] Unhandled error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
