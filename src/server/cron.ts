import { and, eq, isNull, lt, ne, gt } from "drizzle-orm";
import { attempts, parentLinks, users } from "@/db/schema";
import { GRACE_SEC, expireAttempt, type Db } from "./attempts";
import { notifyResult, sendStatus } from "./notify";
import { reminderRecipients } from "./daily";
import { dueReminders } from "./teacher";
import { dailyReport, getMeta, setMeta } from "./monitor";
import { notifyAdmins } from "./notify";
import { markSent, weeklyRecipients, weeklyReport } from "./parents";
import { weeklyResults } from "./tilla";
import { weekOf } from "./goal";
import { mockDayReminders } from "./mock";

type Status = "ok" | "blocked" | "error" | "off";

/**
 * Xabarlarni partiyalab yuboradi: `batch` tadan parallel, partiya kamida `minMs` (Telegram limiti ~30 xabar/s → 20/s).
 * `deadline` (Date.now() bo'yicha) o'tsa to'xtaydi — qolganlari `skipped`; "off" (bot tokeni yo'q) — darhol to'xtaydi.
 */
export async function fanOut<T>(items: T[], send: (x: T) => Promise<Status>, o: { batch?: number; minMs: number; deadline: number }) {
  const batch = o.batch ?? 20;
  let ok = 0, i = 0;
  for (; i < items.length; i += batch) {
    if (Date.now() >= o.deadline) break;
    const t0 = Date.now();
    const res = await Promise.all(items.slice(i, i + batch).map((x) => send(x).catch((e): Status => { console.error("CRON XABARI:", e); return "error"; })));
    ok += res.filter((r) => r === "ok").length;
    if (res.includes("off")) return { ok, skipped: 0 };
    const rest = o.minMs - (Date.now() - t0);
    if (rest > 0 && i + batch < items.length) await new Promise((r) => setTimeout(r, rest));
  }
  return { ok, skipped: Math.max(0, items.length - i) };
}

/**
 * Kunlik vazifa (Vercel Cron, Hobby rejasida kuniga 1 marta; funksiya limiti 60 s):
 * 1) vaqti o'tgan, lekin hech kim ochmagan urinishlarni yakunlaydi (baholaydi);
 * 2) natijasi hali yuborilmagan yakunlangan urinishlar haqida foydalanuvchiga xabar beradi (oxirgi 7 kun);
 * 3) dushanba: o'tgan haftaning Tilla reytingi — medallar va har bir o'quvchiga o'rinlari (haftasiga bir marta, `meta`);
 * 4) yakshanba kuni ota-onalarga haftalik hisobot (bloklagan ota-ona bog'lanishi o'chadi);
 * 5) haftalik mock kuni ro'yxatdagilarga eslatma; uyga vazifa muddati eslatmasi; 6) kunlik test eslatmasi (04:00 UTC = 09:00 Toshkent).
 * Haftalik xabarlar kunlik eslatmalardan oldin (vaqt yetmasa, kunlik eslatma yo'qolgani kamroq zarar).
 * Xabarlar partiyalab (`fanOut`), `budgetMs` tugasa qolganlari o'tkazib yuboriladi (`skipped`) va adminlarga yoziladi.
 */
export async function dailyJob(db: Db, now = new Date(), opts: { pauseMs?: number; budgetMs?: number } = {}) {
  const deadline = Date.now() + (opts.budgetMs ?? 45_000);
  const fan = { minMs: opts.pauseMs ?? 1000, deadline };
  let skipped = 0;
  const overdue = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.status, "in_progress"), lt(attempts.deadlineAt, new Date(now.getTime() - GRACE_SEC * 1000))));
  for (const a of overdue) await expireAttempt(db, a);

  const pending = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(ne(attempts.status, "in_progress"), isNull(attempts.notifiedAt), gt(attempts.submittedAt, new Date(now.getTime() - 7 * 86400_000))));
  const results = await fanOut(pending, async (p) => ((await notifyResult(db, p.id, now)) ? "ok" : "error"), { ...fan, batch: 5 });
  skipped += results.skipped;

  // 3) dushanba: haftalik reyting yakunlari (cron bir kunda qayta ishlasa ham — bir marta)
  let rating = 0;
  const w = weekOf(now);
  if (w.today === w.start && (await getMeta<string>(db, "rating.week"))?.value !== w.start) {
    await setMeta(db, "rating.week", w.start, now);
    const res = await weeklyResults(db, now).catch((e) => { console.error("REYTING YAKUNI:", e); return null; });
    const r = await fanOut(res?.messages ?? [], (m) => sendStatus(m.telegramId, m.text), fan);
    rating = r.ok; skipped += r.skipped;
  }

  // 4) yakshanba: ota-onalarga haftalik hisobot
  const par = await fanOut(await weeklyRecipients(db, now), async (l) => {
    const text = await weeklyReport(db, l.studentId, now, l.language === "ru" ? "ru" : "uz").catch((e) => { console.error("OTA-ONA HISOBOTI:", e); return null; });
    if (!text) return "error";
    const st = await sendStatus(l.parentTelegramId, text);
    if (st === "ok") await markSent(db, l.id, now);
    if (st === "blocked") await db.delete(parentLinks).where(eq(parentLinks.id, l.id));
    return st;
  }, { ...fan, batch: 5 });
  skipped += par.skipped;

  // haftalik mock kuni: ro'yxatdagilarga eslatma (har mock uchun bir marta)
  const mk = await fanOut(await mockDayReminders(db, now).catch((e) => { console.error("MOCK ESLATMA:", e); return []; }), (r) => sendStatus(r.telegramId, r.text), fan);
  skipped += mk.skipped;

  const hw = await fanOut(await dueReminders(db, now), (r) => sendStatus(r.telegramId, r.text), fan);
  skipped += hw.skipped;

  const rem = await fanOut(await reminderRecipients(db, now), async (r) => {
    const st = await sendStatus(r.telegramId, r.text);
    if (st === "blocked") await db.update(users).set({ dailyReminder: false }).where(eq(users.id, r.userId));
    return st;
  }, fan);
  skipped += rem.skipped;

  const sent = results.ok, reminded = rem.ok, homework = hw.ok, parents = par.ok;
  const result = { expired: overdue.length, notified: sent, reminded, homework, parents, rating, mock: mk.ok, skipped };
  // kechagi kun hisoboti adminlarga; oxirgi ishga tushish /health uchun
  const report = await dailyReport(db, now);
  await notifyAdmins(skipped ? `${report.text}\n\n⚠️ Cron vaqti yetmadi: ${skipped} ta xabar yuborilmadi.` : report.text);
  await setMeta(db, "cron.last", result, now);
  return result;
}
