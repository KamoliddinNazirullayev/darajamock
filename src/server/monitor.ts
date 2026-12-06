import { and, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { attempts, errorLog, events, meta, reports, users } from "@/db/schema";
import type { Db } from "./attempts";
import { tashkentDay } from "./daily";
import { notifyAdmins, telegramApi } from "./notify";

/**
 * Monitoring: xato xabarlari (adminlarga, 10 daqiqada bir imzo — bir marta), voronka hodisalari,
 * kunlik hisobot, /health. Maxfiy ma'lumot (token, initData, baza manzili, javoblar) yozilmaydi.
 */
export const ALERT_EVERY_MS = 10 * 60_000;

/** Xato matnidan maxfiy narsalarni olib tashlaydi va qisqartiradi. */
export function scrub(text: string) {
  return text
    .replace(/postgres(ql)?:\/\/\S+/gi, "postgres://***")
    .replace(/bot\d+:[\w-]{20,}/g, "bot***")
    .replace(/\b\d{6,}:[\w-]{30,}\b/g, "***")
    .replace(/(tma |hash=|initData=)\S+/gi, "$1***")
    .replace(/\s+/g, " ")
    .slice(0, 300);
}

export function errorSignature(route: string, e: unknown) {
  const name = e instanceof Error ? e.constructor.name : typeof e;
  const msg = scrub(e instanceof Error ? e.message : String(e)).replace(/\d+/g, "#").slice(0, 120);
  return { signature: `${route}|${name}|${msg}`.slice(0, 400), name, message: scrub(e instanceof Error ? e.message : String(e)) };
}

/**
 * Xatoni yozadi; shu imzo bo'yicha oxirgi 10 daqiqada xabar yuborilmagan bo'lsa — adminlarga yuboradi.
 * notified_at sharti UPDATE ichida: bir vaqtdagi bir nechta instansiya bitta xabar yuboradi.
 */
export async function reportError(db: Db, route: string, e: unknown, now = new Date()) {
  const { signature, name, message } = errorSignature(route, e);
  await db
    .insert(errorLog)
    .values({ signature, route, message, firstAt: now, lastAt: now })
    .onConflictDoUpdate({ target: errorLog.signature, set: { count: sql`${errorLog.count} + 1`, lastAt: now, message } });
  const claimed = await db
    .update(errorLog)
    .set({ notifiedAt: now })
    .where(and(eq(errorLog.signature, signature), sql`(${errorLog.notifiedAt} is null or ${errorLog.notifiedAt} < ${new Date(now.getTime() - ALERT_EVERY_MS).toISOString()})`))
    .returning({ count: errorLog.count });
  if (!claimed.length) return false;
  const time = now.toLocaleString("en-GB", { timeZone: "Asia/Tashkent" });
  await notifyAdmins(`🚨 Server xatosi\n${route}\n${name}: ${message}\nVaqt: ${time} (Toshkent)\nJami: ${claimed[0].count} marta\n\nKeyingi xabar shu xato uchun 10 daqiqadan keyin.`);
  return true;
}

/** Xatoni hisobotga yozishning o'zi xato bersa ham asosiy javob buzilmasin. */
export async function reportErrorSafe(getDb: () => Db, route: string, e: unknown) {
  try { await reportError(getDb(), route, e); } catch (x) { console.error("MONITOR XATOSI:", x); }
}

export type EventName = "app_open" | "profile_done" | "blits_done" | "exam_started" | "exam_finished" | "guide_sent";

/** Hodisani yozadi (foydalanuvchi + hodisa + kun bo'yicha bir marta). */
export async function track(db: Db, userId: number, name: EventName, now = new Date()) {
  try {
    await db.insert(events).values({ userId, name, day: tashkentDay(now), at: now }).onConflictDoNothing();
  } catch (e) {
    console.error("TRACK XATOSI:", e);
  }
}

export async function setMeta(db: Db, key: string, value: unknown, now = new Date()) {
  await db.insert(meta).values({ key, value, updatedAt: now }).onConflictDoUpdate({ target: meta.key, set: { value, updatedAt: now } });
}
export async function getMeta<T>(db: Db, key: string) {
  const [r] = await db.select().from(meta).where(eq(meta.key, key));
  return r ? { value: r.value as T, at: r.updatedAt } : null;
}

/** Toshkent kuni [00:00, 24:00) UTC chegaralari. */
function dayRange(day: string) {
  const start = new Date(Date.parse(day + "T00:00:00Z") - 5 * 3600_000);
  return { start, end: new Date(start.getTime() + 86400_000) };
}

/** Kecha (Toshkent) bo'yicha qisqa hisobot. */
export async function dailyReport(db: Db, now = new Date()) {
  const day = new Date(Date.parse(tashkentDay(now) + "T00:00:00Z") - 86400_000).toISOString().slice(0, 10);
  const { start, end } = dayRange(day);
  const inDay = (col: any) => and(gte(col, start), lt(col, end));
  const [u] = await db.select({
    created: sql<number>`count(*) filter (where ${users.createdAt} >= ${start.toISOString()} and ${users.createdAt} < ${end.toISOString()})::int`,
    registered: sql<number>`count(*) filter (where ${users.registeredAt} >= ${start.toISOString()} and ${users.registeredAt} < ${end.toISOString()})::int`,
    total: sql<number>`count(*)::int`,
  }).from(users);
  const [a] = await db.select({
    started: sql<number>`count(*) filter (where ${attempts.startedAt} >= ${start.toISOString()} and ${attempts.startedAt} < ${end.toISOString()})::int`,
    finished: sql<number>`count(*) filter (where ${attempts.submittedAt} >= ${start.toISOString()} and ${attempts.submittedAt} < ${end.toISOString()})::int`,
    avg: sql<number | null>`round(avg(${attempts.scaledScore}) filter (where ${attempts.submittedAt} >= ${start.toISOString()} and ${attempts.submittedAt} < ${end.toISOString()}), 1)::float`,
  }).from(attempts);
  const [{ openReports }] = await db.select({ openReports: sql<number>`count(*)::int` }).from(reports).where(eq(reports.resolved, false));
  const [{ errors }] = await db.select({ errors: sql<number>`coalesce(sum(${errorLog.count}), 0)::int` }).from(errorLog).where(inDay(errorLog.lastAt));
  const funnelRows = await db.select({ name: events.name, n: sql<number>`count(distinct ${events.userId})::int` }).from(events).where(eq(events.day, day)).groupBy(events.name);
  const f = Object.fromEntries(funnelRows.map((r) => [r.name, r.n])) as Record<string, number>;
  const pct = (x: number, y: number) => (y ? `${Math.round((x / y) * 100)}%` : "—");
  const funnel = { app_open: f.app_open ?? 0, profile_done: f.profile_done ?? 0, blits_done: f.blits_done ?? 0, exam_started: f.exam_started ?? 0, exam_finished: f.exam_finished ?? 0 };
  const text = [
    `📈 Kunlik hisobot — ${day.split("-").reverse().join(".")}`,
    "",
    `Yangi foydalanuvchilar: ${u.created} (jami ${u.total})`,
    `Profil to'ldirgan: ${u.registered}`,
    `Imtihon: boshlangan ${a.started}, yakunlangan ${a.finished}${a.avg !== null ? `, o'rtacha ${a.avg}` : ""}`,
    `Ochiq xato xabarlari: ${openReports}`,
    `Server xatolari: ${errors}`,
    "",
    "Voronka (noyob foydalanuvchilar):",
    `ochgan ${funnel.app_open} → profil ${funnel.profile_done} (${pct(funnel.profile_done, funnel.app_open)}) → blits ${funnel.blits_done} (${pct(funnel.blits_done, funnel.app_open)}) → boshlagan ${funnel.exam_started} (${pct(funnel.exam_started, funnel.app_open)}) → yakunlagan ${funnel.exam_finished} (${pct(funnel.exam_finished, funnel.exam_started)})`,
    "",
    "Natijalar taxminiy (rasmiy Rasch emas).",
  ].join("\n");
  return { day, users: u, attempts: a, openReports, errors, funnel, text };
}

/** /health: baza, oxirgi cron, webhook holati, oxirgi 24 soat xatolari. */
export async function health(db: Db, now = new Date()) {
  const t0 = Date.now();
  let dbOk = true;
  try { await db.execute(sql`select 1`); } catch { dbOk = false; }
  const dbMs = Date.now() - t0;
  const cron = await getMeta<Record<string, unknown>>(db, "cron.last").catch(() => null);
  let webhook: { pending: number; lastError: string | null } | null = null;
  try {
    const info = await telegramApi()?.getWebhookInfo();
    if (info) webhook = { pending: info.pending_update_count, lastError: info.last_error_message ? scrub(info.last_error_message) : null };
  } catch { webhook = null; }
  const [{ errors }] = await db.select({ errors: sql<number>`coalesce(sum(${errorLog.count}), 0)::int` }).from(errorLog)
    .where(gte(errorLog.lastAt, new Date(now.getTime() - 86400_000))).catch(() => [{ errors: -1 }]);
  const ago = (d: Date) => { const m = Math.round((now.getTime() - d.getTime()) / 60000); return m < 60 ? `${m} daqiqa oldin` : `${Math.round(m / 60)} soat oldin`; };
  const text = [
    "🩺 Holat",
    `Baza: ${dbOk ? `✅ ${dbMs} ms` : "❌ ulanib bo'lmadi"}`,
    `Oxirgi cron: ${cron ? `${ago(cron.at)} · ${JSON.stringify(cron.value)}` : "hali ishlamagan"}`,
    `Webhook: ${webhook ? `kutilmoqda ${webhook.pending}${webhook.lastError ? ` · oxirgi xato: ${webhook.lastError}` : " · xato yo'q"}` : "ma'lumot yo'q"}`,
    `Server xatolari (24 soat): ${errors}`,
  ].join("\n");
  return { dbOk, dbMs, cron, webhook, errors, text };
}

/** Faol foydalanuvchilar: profil to'ldirganlar soni (admin hisobot uchun yordamchi). */
export async function registeredCount(db: Db) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(isNotNull(users.registeredAt));
  return n;
}
