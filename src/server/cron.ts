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

/**
 * Kunlik vazifa (Vercel Cron, Hobby rejasida kuniga 1 marta):
 * 1) vaqti o'tgan, lekin hech kim ochmagan urinishlarni yakunlaydi (baholaydi);
 * 2) natijasi hali yuborilmagan yakunlangan urinishlar haqida foydalanuvchiga xabar beradi (oxirgi 7 kun);
 * 3) kunlik test eslatmasi (04:00 UTC = 09:00 Toshkent): faol, eslatmasi yoqilgan, bugun test qilmaganlarga.
 * 4) yakshanba kuni ota-onalarga haftalik hisobot (bloklagan ota-ona bog'lanishi o'chadi).
 * 5) dushanba: o'tgan haftaning Tilla reytingi — medallar va har bir o'quvchiga o'rinlari (haftasiga bir marta, `meta`).
 *    Telegram limiti (~30 xabar/s) uchun xabarlar orasida pauza; botni bloklaganlarda eslatma o'chiriladi.
 */
export async function dailyJob(db: Db, now = new Date(), opts: { pauseMs?: number } = {}) {
  const overdue = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.status, "in_progress"), lt(attempts.deadlineAt, new Date(now.getTime() - GRACE_SEC * 1000))));
  for (const a of overdue) await expireAttempt(db, a);

  const pending = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(ne(attempts.status, "in_progress"), isNull(attempts.notifiedAt), gt(attempts.submittedAt, new Date(now.getTime() - 7 * 86400_000))));
  let sent = 0;
  for (const p of pending) if (await notifyResult(db, p.id, now)) sent++;
  const pause = opts.pauseMs ?? 40;
  let reminded = 0;
  for (const r of await reminderRecipients(db, now)) {
    const st = await sendStatus(r.telegramId, r.text);
    if (st === "off") break;
    if (st === "ok") reminded++;
    if (st === "blocked") await db.update(users).set({ dailyReminder: false }).where(eq(users.id, r.userId));
    if (pause) await new Promise((res) => setTimeout(res, pause));
  }
  let homework = 0;
  for (const r of await dueReminders(db, now)) {
    if ((await sendStatus(r.telegramId, r.text)) === "ok") homework++;
    if (pause) await new Promise((res) => setTimeout(res, pause));
  }
  // 4) yakshanba: ota-onalarga haftalik hisobot
  let parents = 0;
  for (const l of await weeklyRecipients(db, now)) {
    const text = await weeklyReport(db, l.studentId, now, l.language === "ru" ? "ru" : "uz").catch((e) => { console.error("OTA-ONA HISOBOTI:", e); return null; });
    if (!text) continue;
    const st = await sendStatus(l.parentTelegramId, text);
    if (st === "off") break;
    if (st === "ok") { parents++; await markSent(db, l.id, now); }
    if (st === "blocked") await db.delete(parentLinks).where(eq(parentLinks.id, l.id));
    if (pause) await new Promise((res) => setTimeout(res, pause));
  }
  // 5) dushanba: haftalik reyting yakunlari (cron bir kunda qayta ishlasa ham — bir marta)
  let rating = 0;
  const w = weekOf(now);
  if (w.today === w.start && (await getMeta<string>(db, "rating.week"))?.value !== w.start) {
    await setMeta(db, "rating.week", w.start, now);
    const res = await weeklyResults(db, now).catch((e) => { console.error("REYTING YAKUNI:", e); return null; });
    for (const m of res?.messages ?? []) {
      const st = await sendStatus(m.telegramId, m.text);
      if (st === "off") break;
      if (st === "ok") rating++;
      if (pause) await new Promise((r) => setTimeout(r, pause));
    }
  }
  const result = { expired: overdue.length, notified: sent, reminded, homework, parents, rating };
  // kechagi kun hisoboti adminlarga; oxirgi ishga tushish /health uchun
  const report = await dailyReport(db, now);
  await notifyAdmins(report.text);
  await setMeta(db, "cron.last", result, now);
  return result;
}
