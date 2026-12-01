import { GrammyError, HttpError } from "grammy";

/** Telegram API xatosini odam tushunadigan qatorga aylantiradi (token yoki maxfiy ma'lumot chiqmaydi). */
export function describeTelegramError(e: unknown): string {
  if (e instanceof GrammyError) {
    if (e.error_code === 401 || e.error_code === 404) {
      return `Telegram tokenni rad etdi (${e.error_code} ${e.description}): TELEGRAM_BOT_TOKEN noto'g'ri. ` +
        "@BotFather → /mybots → bot → API Token dan qayta nusxalab, Vercel'da yangilang va qayta deploy qiling.";
    }
    return `Telegram API xatosi ${e.method}: ${e.error_code} ${e.description}`;
  }
  if (e instanceof HttpError) return `Telegram'ga ulanib bo'lmadi: ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}
