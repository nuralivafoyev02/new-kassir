import { Router, type IRouter } from "express";
import { createBot } from "../lib/bot";

const router: IRouter = Router();

let botStarted = false;

if (process.env.TELEGRAM_BOT_TOKEN) {
  const bot = createBot(process.env.TELEGRAM_BOT_TOKEN);

  bot.launch().then(() => {
    console.log("Telegram bot started (long polling)");
    botStarted = true;
  }).catch((err) => {
    console.error("Failed to start Telegram bot:", err);
  });

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
} else {
  console.warn("TELEGRAM_BOT_TOKEN not set — bot disabled. Add it to environment variables.");
}

router.get("/bot/status", (_req, res) => {
  res.json({
    enabled: !!process.env.TELEGRAM_BOT_TOKEN,
    started: botStarted,
  });
});

export default router;
