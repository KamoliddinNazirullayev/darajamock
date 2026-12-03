import { and, eq, isNull, lt, ne, gt } from "drizzle-orm";
import { attempts, users } from "@/db/schema";
import { GRACE_SEC, expireAttempt, type Db } from "./attempts";
import { notifyResult, sendStatus } from "./notify";
import { reminderRecipients } from "./daily";
import { dueReminders } from "./teacher";
import { dailyReport, setMeta } from "./monitor";
import { notifyAdmins } from "./notify";

/**
 * Kunlik vazifa (Vercel Cron, Hobby rejasida kuniga 1 marta):
 * 1) vaqti o'tgan, lekin hech kim ochmagan urinishlarni yakunlaydi (baholaydi);
 * 2) natijasi hali yuborilmagan yakunlangan urinishlar haqida foydalanuvchiga xabar beradi (oxirgi 7 kun);
 * 3) kunlik test eslatmasi (04:00 UTC = 09:00 Toshkent): faol, eslatmasi yoqilgan, bugun test qilmaganlarga.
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
  const result = { expired: overdue.length, notified: sent, reminded, homework };
  // kechagi kun hisoboti adminlarga; oxirgi ishga tushish /health uchun
  const report = await dailyReport(db, now);
  await notifyAdmins(report.text);
  await setMeta(db, "cron.last", result, now);
  return result;
}
