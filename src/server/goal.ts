import { and, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { attempts, dailyTests, practiceLog, users } from "@/db/schema";
import { LEVEL_THRESHOLDS, round1 } from "@/lib/scoring";
import { TARGET_LEVELS, type TargetLevel } from "@/lib/profile";
import { ApiError, type Db } from "./attempts";
import { tashkentDay } from "./daily";
import { myStats } from "./mystats";

/**
 * Maqsadim: maqsad daraja (users.target_level) + imtihon kuni (users.exam_date).
 * Joriy daraja — oxirgi 3 ta yakunlangan imtihon o'rtachasi (taxminiy). Haftalik reja (Toshkent haftasi, Du–Ya):
 * kunlik test, to'liq imtihon, zaif mavzular bo'yicha mashq — bajarilishi mavjud ma'lumotdan hisoblanadi.
 */
const DAY = 86400_000;
const RECENT = 3;
export const DAILY_TARGET = 5;
export const PRACTICE_TARGET = 30;

const minFor = (level: string | null) => (level ? LEVEL_THRESHOLDS.find(([, l]) => l === level)?.[0] ?? null : null);
const dayMs = (day: string) => Date.parse(day + "T00:00:00Z");
const addDays = (day: string, n: number) => new Date(dayMs(day) + n * DAY).toISOString().slice(0, 10);

/** Toshkent haftasining dushanbasi va yakshanbasi. */
export function weekOf(now: Date) {
  const today = tashkentDay(now);
  const dow = (new Date(dayMs(today)).getUTCDay() + 6) % 7; // 0 = dushanba
  const start = addDays(today, -dow);
  return { today, start, end: addDays(start, 6), startAt: new Date(dayMs(start) - 5 * 3600_000) };
}

export async function setGoal(db: Db, userId: number, raw: unknown, now = new Date()) {
  const r = (raw ?? {}) as Record<string, unknown>;
  const level = r.level == null || r.level === "" ? null : String(r.level);
  if (level !== null && !(TARGET_LEVELS as readonly string[]).includes(level)) throw new ApiError(400, "Daraja noto'g'ri");
  const examDate = r.examDate == null || r.examDate === "" ? null : String(r.examDate);
  if (examDate !== null) {
    const today = tashkentDay(now);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate) || Number.isNaN(dayMs(examDate))) throw new ApiError(400, "Sana noto'g'ri");
    if (examDate < today) throw new ApiError(400, "Sana o'tib ketgan");
    if (examDate > addDays(today, 400)) throw new ApiError(400, "Sana juda uzoq");
  }
  await db.update(users).set({ targetLevel: level as TargetLevel | null, examDate }).where(eq(users.id, userId));
  return myGoal(db, userId, now);
}

export async function myGoal(db: Db, userId: number, now = new Date()) {
  const [u] = await db.select({ level: users.targetLevel, examDate: users.examDate }).from(users).where(eq(users.id, userId));
  const level = u?.level ?? null;
  const min = minFor(level);
  const { today, start, end, startAt } = weekOf(now);
  const examDate = u?.examDate && u.examDate >= today ? u.examDate : null;
  const daysLeft = examDate ? Math.round((dayMs(examDate) - dayMs(today)) / DAY) : null;
  const weeksLeft = daysLeft !== null ? Math.max(1, Math.ceil(daysLeft / 7)) : null;

  const stats = await myStats(db, userId, now);
  const scores = stats.trend.map((t) => t.score);
  const recent = scores.slice(-RECENT);
  const current = recent.length ? round1(recent.reduce((s, x) => s + x, 0) / recent.length) : null;
  const gap = min !== null && current !== null ? Math.max(0, round1(min - current)) : null;
  const weak = stats.topics.filter((t) => t.total >= 4 && t.percent < 70 && t.id !== "other").slice(0, 3)
    .map((t) => ({ id: t.id, label: t.label, percent: t.percent }));

  // haftalik bajarilish
  const [dailyDone] = await db.select({ n: sql<number>`count(*)::int` }).from(dailyTests)
    .where(and(eq(dailyTests.userId, userId), gte(dailyTests.day, start), sql`${dailyTests.day} <= ${end}`, sql`${dailyTests.submittedAt} is not null`));
  const [examsDone] = await db.select({ n: sql<number>`count(*)::int` }).from(attempts)
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "in_progress"), gte(attempts.submittedAt, startAt)));
  const weakIds = weak.map((w) => w.id);
  const [practiceDone] = await db.select({ n: sql<number>`count(*)::int` }).from(practiceLog)
    .where(and(eq(practiceLog.userId, userId), gte(practiceLog.at, startAt), ...(weakIds.length ? [inArray(practiceLog.topic, weakIds)] : [])));

  // tezroq tayyorlanish kerak bo'lsa — haftasiga 2 ta imtihon
  const examTarget = gap !== null && gap > 10 && weeksLeft !== null && weeksLeft <= 4 ? 2 : 1;
  const plan = [
    { id: "daily" as const, title: "Kunlik test", done: Math.min(dailyDone.n, DAILY_TARGET), target: DAILY_TARGET, unit: "kun" },
    { id: "exam" as const, title: "To'liq mock imtihon", done: Math.min(examsDone.n, examTarget), target: examTarget, unit: "ta" },
    { id: "practice" as const, title: weak.length ? `Mashq: ${weak[0].label}` : "Mavzular bo'yicha mashq", done: Math.min(practiceDone.n, PRACTICE_TARGET), target: PRACTICE_TARGET, unit: "savol", topic: weak[0]?.id ?? null },
  ];

  return {
    level, min, examDate, daysLeft,
    current, best: stats.best, exams: stats.exams,
    gap, reached: gap === 0,
    // har hafta qancha ball qo'shish kerak (sana va ball bo'lsa)
    perWeek: gap && weeksLeft ? round1(gap / weeksLeft) : null,
    weak,
    week: { start, end, plan, done: plan.filter((p) => p.done >= p.target).length },
  };
}
