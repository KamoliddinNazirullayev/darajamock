import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gte, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import { attempts, dailyTests, exams, parentCodes, parentLinks, users } from "@/db/schema";
import { displayName } from "@/lib/profile";
import { ApiError, getResult, type Db } from "./attempts";
import { cardsOverview } from "./cards";
import { notebookOverview, streakOf, tashkentDay } from "./daily";
import { myAssignments } from "./teacher";
import { variantNames } from "./variants";
import { langFromCode, tr, type Lang } from "@/lib/i18n";

/**
 * Ota-ona hisoboti: o'quvchi profilda havola yaratadi (rozilik), ota-ona botda ochadi va har yakshanba
 * haftalik hisobot oladi (/farzand — istalgan vaqtda). O'quvchi ham, ota-ona ham ulanishni uzadi.
 * Hisobotda javoblar/kalit yo'q — faqat ball, faollik va mavzu foizlari.
 */
export const CODE_TTL_DAYS = 7;
export const MAX_PARENTS = 3;
export const CODE_PREFIX = "p_";
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

const newCode = () => [...randomBytes(10)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
const ddmm = (day: string) => day.split("-").reverse().slice(0, 2).join(".");
const addDays = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
/** Toshkent kuni boshlanishi (UTC). */
const dayStart = (day: string) => new Date(Date.parse(day + "T00:00:00Z") - 5 * 3600_000);

/** O'quvchi uchun: ulangan ota-onalar va amaldagi kod. */
export async function parentOverview(db: Db, userId: number, now = new Date()) {
  const links = await db.select().from(parentLinks).where(eq(parentLinks.studentId, userId)).orderBy(asc(parentLinks.id));
  const [code] = await db.select().from(parentCodes)
    .where(and(eq(parentCodes.userId, userId), gte(parentCodes.expiresAt, now))).orderBy(desc(parentCodes.createdAt)).limit(1);
  return {
    parents: links.map((l) => ({ id: l.id, name: l.parentName ?? "Ota-ona", since: l.createdAt })),
    code: code ? { code: code.code, expiresAt: code.expiresAt } : null,
    max: MAX_PARENTS,
  };
}

/** Yangi kod (eskilari bekor bo'ladi). */
export async function createParentCode(db: Db, userId: number, now = new Date()) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(parentLinks).where(eq(parentLinks.studentId, userId));
  if (n >= MAX_PARENTS) throw new ApiError(400, `Ko'pi bilan ${MAX_PARENTS} ta ota-ona ulash mumkin`);
  await db.delete(parentCodes).where(eq(parentCodes.userId, userId));
  const code = newCode();
  const expiresAt = new Date(now.getTime() + CODE_TTL_DAYS * 86400_000);
  await db.insert(parentCodes).values({ code, userId, createdAt: now, expiresAt });
  return { code, expiresAt };
}

export async function removeParent(db: Db, userId: number, linkId: unknown) {
  if (typeof linkId !== "number" || !Number.isInteger(linkId)) throw new ApiError(400, "id kerak");
  const rows = await db.delete(parentLinks).where(and(eq(parentLinks.id, linkId), eq(parentLinks.studentId, userId))).returning();
  if (!rows.length) throw new ApiError(404, "Topilmadi");
  return { removed: true, parentTelegramId: rows[0].parentTelegramId };
}

type LinkResult =
  | { status: "linked" | "already"; studentName: string; studentTelegramId: number }
  | { status: "invalid" | "self" | "full" };

/** Ota-ona botda kodni ochdi. Kod bir necha ota-ona uchun ishlaydi (muddati ichida, limitgacha). */
export async function linkParent(db: Db, parent: { id: number; first_name?: string; last_name?: string; language_code?: string }, rawCode: string, now = new Date()): Promise<LinkResult> {
  const code = rawCode.trim().replace(/^p_/i, "").toLowerCase();
  if (!/^[a-z0-9]{6,20}$/.test(code)) return { status: "invalid" };
  const [c] = await db.select().from(parentCodes).where(and(eq(parentCodes.code, code), gte(parentCodes.expiresAt, now)));
  if (!c) return { status: "invalid" };
  const [student] = await db.select().from(users).where(eq(users.id, c.userId));
  if (!student) return { status: "invalid" };
  if (student.telegramId === parent.id) return { status: "self" };
  const studentName = displayName(student);
  const parentName = [parent.first_name, parent.last_name].filter(Boolean).join(" ") || null;
  const existing = await db.select().from(parentLinks).where(eq(parentLinks.studentId, student.id));
  if (existing.some((l) => l.parentTelegramId === parent.id)) return { status: "already", studentName, studentTelegramId: student.telegramId };
  if (existing.length >= MAX_PARENTS) return { status: "full" };
  await db.insert(parentLinks).values({ studentId: student.id, parentTelegramId: parent.id, parentName, language: langFromCode(parent.language_code), createdAt: now }).onConflictDoNothing();
  return { status: "linked", studentName, studentTelegramId: student.telegramId };
}

/** Ota-ona /stop: barcha bog'lanishlarni uzadi; o'quvchilarga xabar berish uchun ro'yxat qaytadi. */
export async function unlinkParent(db: Db, parentTelegramId: number) {
  const rows = await db.delete(parentLinks).where(eq(parentLinks.parentTelegramId, parentTelegramId)).returning({ studentId: parentLinks.studentId });
  if (!rows.length) return [];
  const st = await db.select({ tg: users.telegramId }).from(users).where(inArray(users.id, rows.map((r) => r.studentId)));
  return st.map((s) => s.tg);
}

/** Oxirgi 7 kun (bugundan oldingi) bo'yicha hisobot matni. */
export async function weeklyReport(db: Db, studentId: number, now = new Date(), lang: Lang = "uz") {
  const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
  const today = tashkentDay(now);
  const from = addDays(today, -7);
  const start = dayStart(from), end = dayStart(today);
  const prevStart = dayStart(addDays(from, -7));
  const [u] = await db.select().from(users).where(eq(users.id, studentId));
  if (!u) throw new ApiError(404, "O'quvchi topilmadi");
  const name = displayName(u);

  const finished = await db
    .select({ id: attempts.id, score: attempts.scaledScore, level: attempts.level, at: attempts.submittedAt, variantId: exams.variantId })
    .from(attempts).innerJoin(exams, eq(attempts.examId, exams.id))
    .where(and(eq(attempts.userId, studentId), ne(attempts.status, "in_progress"), gte(attempts.submittedAt, prevStart), lt(attempts.submittedAt, end)))
    .orderBy(asc(attempts.submittedAt));
  const week = finished.filter((a) => a.at! >= start);
  const prevWeek = finished.filter((a) => a.at! < start);
  const best = (xs: typeof finished) => (xs.length ? Math.max(...xs.map((a) => Number(a.score))) : null);
  const b = best(week), pb = best(prevWeek);

  const lines = [L("👨‍👩‍👦 Haftalik hisobot — {name}", { name }), `${ddmm(from)}–${ddmm(addDays(today, -1))}`, ""];
  if (week.length) {
    lines.push(L("📝 Mock imtihon: {n} ta", { n: week.length }));
    const vn = await variantNames(db);
    for (const a of week) lines.push("   • " + L("{v}: {s} / 75 ball, daraja {l}", { v: L(vn(a.variantId)), s: Number(a.score), l: a.level ?? "—" }));
    if (pb !== null && b !== null) {
      const d = Math.round((b - pb) * 10) / 10;
      lines.push("   " + L("Eng yaxshi natija o'tgan haftaga nisbatan: {d}", { d: d > 0 ? `+${d} 📈` : d < 0 ? `${d}` : L("o'zgarishsiz") }));
    }
    const last = week[week.length - 1];
    const r = await getResult(db, studentId, last.id, now);
    const weak = r.topics.filter((t) => t.total >= 2).sort((x, y) => x.percent - y.percent)[0];
    const strong = r.topics.filter((t) => t.total >= 2).sort((x, y) => y.percent - x.percent)[0];
    if (strong && strong.percent >= 60) lines.push("   " + L("💪 Kuchli mavzu: {t} ({p}%)", { t: L(strong.label), p: strong.percent }));
    if (weak && weak.percent < 60 && weak.id !== strong?.id) lines.push("   " + L("🎯 E'tibor kerak: {t} ({p}%)", { t: L(weak.label), p: weak.percent }));
  } else {
    lines.push(L("📝 Bu hafta mock imtihon topshirilmadi."));
  }

  const [{ days }] = await db.select({ days: sql<number>`count(*)::int` }).from(dailyTests)
    .where(and(eq(dailyTests.userId, studentId), gte(dailyTests.day, from), lt(dailyTests.day, today), sql`${dailyTests.submittedAt} is not null`));
  const streak = await streakOf(db, studentId, now);
  lines.push(L("🔥 Kunlik test: 7 kundan {n} kun", { n: days }) + (streak.current > 1 ? " · " + L("ketma-ket {n} kun", { n: streak.current }) : ""));
  const cards = await cardsOverview(db, studentId, now);
  lines.push(L("📅 Sana kartochkalari: o'rganilgan {a} / {b}", { a: cards.learned, b: cards.total }));
  const nb = await notebookOverview(db, studentId);
  lines.push(L("📕 Xatolar daftari: {n} ta savol takrorlanishi kerak", { n: nb.count }) + (nb.cleared ? ", " + L("{n} tasi o'zlashtirilgan", { n: nb.cleared }) : ""));
  const tasks = (await myAssignments(db, studentId, now)).filter((t) => t.dueDay >= from);
  if (tasks.length) lines.push(L("📚 Uyga vazifa: {a} / {b} bajarildi", { a: tasks.filter((t) => t.done).length, b: tasks.length }) + (tasks.some((t) => t.overdue && !t.done) ? " " + L("(muddati o'tgani bor)") : ""));

  const active = week.length > 0 || days > 0;
  lines.push("", active ? L("Davom etsin! 👏") : L("Bu hafta faollik bo'lmadi — farzandingizni qo'llab-quvvatlang 🙂"));
  lines.push("", L("Natijalar taxminiy (rasmiy Rasch hisobi emas). To'xtatish: /stop"));
  return lines.join("\n");
}

/** /farzand: ulangan barcha o'quvchilar hisoboti. */
export async function parentReports(db: Db, parentTelegramId: number, now = new Date()) {
  const links = await db.select().from(parentLinks).where(eq(parentLinks.parentTelegramId, parentTelegramId)).orderBy(asc(parentLinks.id));
  return Promise.all(links.map((l) => weeklyReport(db, l.studentId, now, l.language === "ru" ? "ru" : "uz")));
}

/** Yakshanba (Toshkent) kuni: shu haftada hali yuborilmagan bog'lanishlar. */
export async function weeklyRecipients(db: Db, now = new Date()) {
  const weekday = new Date(Date.parse(tashkentDay(now) + "T00:00:00Z")).getUTCDay();
  if (weekday !== 0) return [];
  const cutoff = new Date(now.getTime() - 6 * 86400_000);
  return db.select().from(parentLinks).where(or(isNull(parentLinks.lastSentAt), lt(parentLinks.lastSentAt, cutoff)));
}

export async function markSent(db: Db, linkId: number, now = new Date()) {
  await db.update(parentLinks).set({ lastSentAt: now }).where(eq(parentLinks.id, linkId));
}
