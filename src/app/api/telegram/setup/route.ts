import { NextResponse } from "next/server";
import { bot } from "@/telegram/bot";

export async function GET(request: Request) {
  if (!bot) {
    return NextResponse.json({ error: "Bot token not configured in .env.local" }, { status: 500 });
  }

  try {
    // Get the current domain dynamically (e.g. your-app.vercel.app)
    const host = request.headers.get("host");
    const protocol = host?.includes("localhost") ? "http" : "https";
    
    // The webhook URL will be our main telegram route
    const webhookUrl = `${protocol}://${host}/api/telegram`;
    
    await bot.api.setWebhook(webhookUrl);
    
    return NextResponse.json({ 
      success: true, 
      message: `Webhook successfully set to ${webhookUrl}`,
      url: webhookUrl
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
