import { Bot } from "grammy";
import { setupHandlers } from "./handlers";

// We keep the bot instance here to export it easily
const botToken = process.env.TELEGRAM_BOT_TOKEN;
export const bot = botToken ? new Bot(botToken) : null;

if (bot) {
  setupHandlers(bot);
}
