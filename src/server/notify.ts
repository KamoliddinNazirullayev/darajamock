import { Api } from "grammy";
import { after } from "next/server";
import { and, desc, eq, isNull, lt, ne } from "drizzle-orm";
import { attempts, users } from "@/db/schema";
import { botToken } from "@/bot/secret";
import { describeTelegramError } from "@/bot/errors";
import { adminIds } from "./access";
import type { Db } from "./attempts";
import { asLang, tr } from "@/lib/i18n";

/**
 * Bot orqali xabar yuborish (eslatma, natija, adminlarga xabar).
 * Xabar yuborilmasa ham asosiy so'rov buzilmaydi: xato faqat logga yoziladi.
 */
let api: Api | null | undefined;
export function telegramApi(): Api | null {
  if (api !== undefined) return api;
  const token = botToken();
  api = token ? new Api(token) : null;
  return api;
}
/** Testlar uchun: soxta API qo'yish yoki tozalash. */
export function setTelegramApi(a: Api | null | undefined) { api = a; }

export async function sendSafe(chatId: number, text: string, extra?: Parameters<Api["sendMessage"]>[2]) {
  const a = telegramApi();
  if (!a) return false;
  try {
    await a.sendMessage(chatId, text, { link_preview_options: { is_disabled: true }, ...extra });
    return true;
  } catch (e) {
    console.error(`XABAR YUBORILMADI (${chatId}): ${describeTelegramError(e)}`);
    return false;
  }
}

/** Holat bilan yuborish: "blocked" — foydalanuvchi botni bloklagan yoki chat yo'q (403/400 chat not found). */
export async function sendStatus(chatId: number, text: string): Promise<"ok" | "blocked" | "error" | "off"> {
  const a = telegramApi();
  if (!a) return "off";
  try {
    await a.sendMessage(chatId, text, { link_preview_options: { is_disabled: true } });
    return "ok";
  } catch (e: any) {
    const code = e?.error_code;
    if (code === 403 || (code === 400 && /chat not found/i.test(e?.description ?? ""))) return "blocked";
    console.error(`XABAR YUBORILMADI (${chatId}): ${describeTelegramError(e)}`);
    return "error";
  }
}

export async function notifyAdmins(text: string) {
  await Promise.all([...adminIds()].map((id) => sendSafe(id, text)));
}

/** Javob qaytgandan keyin bajariladi (Next `after`). So'rov kontekstidan tashqarida (testlar) — darhol, kutmasdan. */
export function defer(task: () => Promise<unknown>) {
  const run = () => task().catch((e) => console.error("Fon vazifasi xatosi:", e));
  try {
    after(run);
  } catch {
    void run();
  }
}

const hhmm = (d: Date) =>
  d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" });

export async function notifyStarted(db: Db, userId: number, deadlineAt: Date) {
  const [u] = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(eq(users.id, userId));
  if (!u) return;
  await sendSafe(u.tg, tr(asLang(u.lang), "⏱ Imtihon boshlandi. Tugash vaqti: {t} (Toshkent).\n\nIlovani yopsangiz ham vaqt davom etadi, javoblaringiz saqlanadi.", { t: hhmm(deadlineAt) }));
}

/**
 * Yakunlangan urinish natijasini foydalanuvchiga bir marta yuboradi.
 * notified_at sharti UPDATE ichida: bir vaqtda ikki joydan chaqirilsa ham bitta xabar ketadi.
 */
export async function notifyResult(db: Db, attemptId: number, now = new Date()) {
  if (!telegramApi()) return false; // bot sozlanmagan: belgilamaymiz, keyin yuboriladi
  const [a] = await db
    .update(attempts)
    .set({ notifiedAt: now })
    .where(and(eq(attempts.id, attemptId), isNull(attempts.notifiedAt), ne(attempts.status, "in_progress")))
    .returning();
  if (!a) return false;
  const [u] = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(eq(users.id, a.userId));
  if (!u) return false;
  const L = (s: string, v?: Record<string, string | number>) => tr(asLang(u.lang), s, v);
  const [prev] = await db
    .select({ score: attempts.scaledScore })
    .from(attempts)
    .where(and(eq(attempts.userId, a.userId), eq(attempts.examId, a.examId), ne(attempts.status, "in_progress"), lt(attempts.id, a.id)))
    .orderBy(desc(attempts.id))
    .limit(1);
  const delta = prev ? Math.round((Number(a.scaledScore) - Number(prev.score)) * 10) / 10 : null;
  const vs = delta === null ? "" : "\n" + L("Oldingi urinishga nisbatan: {d}", { d: delta > 0 ? `+${delta} 📈` : delta < 0 ? `${delta}` : L("o'zgarishsiz") });
  const head = a.status === "expired" ? L("⌛ Imtihon vaqti tugadi, javoblaringiz baholandi.") : L("✅ Imtihon yakunlandi.");
  const ok = await sendSafe(
    u.tg,
    `${head}\n\n${L("Natija: {s} / 75 ball\nDaraja: {l}", { s: Number(a.scaledScore), l: a.level ?? "—" })}${vs}\n\n${L("Taxminiy natija: rasmiy Rasch hisobi emas. Batafsil tahlil ilovada.")}`,
  );
  // yuborilmadi (tarmoq xatosi va h.k.): belgini qaytaramiz, kunlik vazifa qayta urinadi
  if (!ok) await db.update(attempts).set({ notifiedAt: null }).where(eq(attempts.id, attemptId));
  return ok;
}
