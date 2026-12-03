import { timingSafeEqual } from "node:crypto";
import { webhookCallback } from "grammy";
import { getBot } from "@/bot/instance";
import { webhookSecret } from "@/bot/secret";
import { describeTelegramError } from "@/bot/errors";
import { getDb } from "@/db/client";
import { reportErrorSafe } from "@/server/monitor";
import { defer } from "@/server/notify";

/**
 * POST /api/bot — Telegram webhook.
 * Faqat X-Telegram-Bot-Api-Secret-Token sarlavhasi webhookSecret() ga teng bo'lsa qabul qilinadi (aks holda 401).
 * Kalit Telegram'ga murojaat qilishdan (getMe) OLDIN tekshiriladi: begona so'rovlar botga yetib bormaydi.
 * Webhook'ni o'rnatish: npm run bot:webhook (Vercel production deploy'da avtomatik)
 */
export async function POST(req: Request) {
  const secretToken = webhookSecret();
  if (!secretToken) {
    console.error("BOT XATOSI: TELEGRAM_BOT_TOKEN o'rnatilmagan");
    return Response.json({ error: "Server sozlanmagan" }, { status: 500 });
  }
  if (!sameSecret(req.headers.get("x-telegram-bot-api-secret-token"), secretToken)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return await webhookCallback(getBot(), "std/http", { secretToken })(req);
  } catch (e) {
    // Odatda: noto'g'ri token (getMe 401/404) yoki APP_URL yo'q. Vercel → Logs da shu qator ko'rinadi.
    console.error(`BOT XATOSI: ${describeTelegramError(e)}`);
    defer(() => reportErrorSafe(getDb, "POST /api/bot (webhook)", new Error(describeTelegramError(e))));
    return Response.json({ error: "Server sozlanmagan" }, { status: 500 });
  }
}

function sameSecret(got: string | null, expected: string): boolean {
  const a = Buffer.from(got ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
