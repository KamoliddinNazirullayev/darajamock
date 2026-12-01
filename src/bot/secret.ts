import { createHmac } from "node:crypto";

/**
 * Webhook maxfiy kaliti. TELEGRAM_WEBHOOK_SECRET berilsa o'sha, aks holda bot tokenidan hosil qilinadi
 * (HMAC, 64 hex belgi). Shunda deploy uchun alohida kalit yaratish shart emas, token almashsa kalit ham almashadi.
 */
export function webhookSecret(env: Record<string, string | undefined> = process.env): string | null {
  if (env.TELEGRAM_WEBHOOK_SECRET) return env.TELEGRAM_WEBHOOK_SECRET.trim();
  const token = botToken(env);
  if (!token) return null;
  return createHmac("sha256", "daraja-telegram-webhook").update(token).digest("hex");
}

/**
 * TELEGRAM_BOT_TOKEN ni tozalab qaytaradi: Vercel'ga nusxalashda qolib ketgan bo'sh joy, qo'shtirnoq
 * va "TELEGRAM_BOT_TOKEN=" prefiksini olib tashlaydi. Bo'sh bo'lsa null.
 */
export function botToken(env: Record<string, string | undefined> = process.env): string | null {
  let t = (env.TELEGRAM_BOT_TOKEN ?? "").trim();
  t = t.replace(/^TELEGRAM_BOT_TOKEN\s*=\s*/, "").trim();
  t = t.replace(/^(["'])(.*)\1$/, "$2").trim();
  return t || null;
}
