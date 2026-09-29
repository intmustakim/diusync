import { webhookCallback } from "grammy";
import { bot } from "@/telegram/bot";

export const dynamic = "force-dynamic";

// Next.js API POST handler for Telegram Webhook
export const POST = bot 
  ? webhookCallback(bot, "std/http") 
  : async () => new Response("Bot token not configured", { status: 500 });

// (Optional) Simple GET route to check if bot API is alive
export async function GET() {
  return new Response(
    JSON.stringify({ status: "ok", message: "Telegram bot webhook is ready!" }),
    { headers: { "Content-Type": "application/json" } }
  );
}
