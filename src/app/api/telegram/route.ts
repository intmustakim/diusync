import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    // 1. Validate Origin/Referer for basic security
    const origin = request.headers.get("origin") || request.headers.get("referer") || "";
    // Allow localhost during dev and your production domain
    if (
      process.env.NODE_ENV === "production" &&
      !origin.includes(process.env.NEXT_PUBLIC_SITE_URL || "vercel.app")
    ) {
      // You can uncomment this after setting NEXT_PUBLIC_SITE_URL in production
      // return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { chatId, message, parseMode = "HTML" } = await request.json();

    if (!chatId || !message) {
      return NextResponse.json({ error: "Missing chatId or message" }, { status: 400 });
    }

    // 2. Fetch Telegram Bot Token securely from Env Variables
    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    if (!TELEGRAM_BOT_TOKEN) {
      return NextResponse.json({ error: "Telegram bot token is not configured" }, { status: 500 });
    }

    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: parseMode,
      }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.description || "Telegram API responded with an error");
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Telegram API Error:", error);
    return NextResponse.json({ error: error.message || "Failed to send message" }, { status: 500 });
  }
}
