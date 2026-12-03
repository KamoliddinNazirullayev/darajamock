import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { answers, attempts, dailyTests, exams, practiceLog } from "@/db/schema";
import { TOPIC_IDS, topicLabel } from "@/lib/topics";
import { loadExamRows, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { cardsOverview } from "./cards";
import { streakOf } from "./daily";
import { variantNames } from "./variants";

/**
 * Shaxsiy statistika: barcha yakunlangan urinishlar bo'yicha bo'limlar va mavzular,
 * o'sish, faollik. Kalit chiqmaydi — faqat foizlar va sonlar.
 */
export type Part = "test" | "block" | "open";
export const PART_LABEL: Record<Part, string> = { test: "Test (1–32)", block: "Moslashtirish (33–35)", open: "Ochiq savollar (36–45)" };
const partOf = (u: { kind: string; no: number }): Part => (u.kind === "open" ? "open" : u.no >= 33 && u.no <= 35 ? "block" : "test");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export async function myStats(db: Db, userId: number, now = new Date()) {
  const done = await db
    .select({ id: attempts.id, examId: attempts.examId, score: attempts.scaledScore, level: attempts.level, at: attempts.submittedAt, variantId: exams.variantId })
    .from(attempts).innerJoin(exams, eq(attempts.examId, exams.id))
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "in_progress")))
    .orderBy(asc(attempts.id));

  const parts: Record<Part, { correct: number; total: number }> = { test: { correct: 0, total: 0 }, block: { correct: 0, total: 0 }, open: { correct: 0, total: 0 } };
  const topics = new Map<string, { correct: number; total: number }>();
  let unanswered = 0, units = 0;

  if (done.length) {
    const saved = await db.select({ attemptId: answers.attemptId, key: answers.unitKey, ok: answers.isCorrect })
      .from(answers).where(inArray(answers.attemptId, done.map((a) => a.id)));
    const byAttempt = new Map<number, Map<string, boolean>>();
    for (const s of saved) {
      const m = byAttempt.get(s.attemptId) ?? new Map<string, boolean>();
      m.set(s.key, !!s.ok);
      byAttempt.set(s.attemptId, m);
    }
    const examCache = new Map<number, { units: ReturnType<typeof unitsFromRows>; index: ReturnType<typeof unitIndex> }>();
    for (const a of done) {
      let ex = examCache.get(a.examId);
      if (!ex) {
        const rows = await loadExamRows(db, a.examId);
        ex = { units: unitsFromRows(rows), index: unitIndex(rows) };
        examCache.set(a.examId, ex);
      }
      const given = byAttempt.get(a.id) ?? new Map<string, boolean>();
      for (const u of ex.units) {
        const ok = given.get(u.key) ?? false;
        if (!given.has(u.key)) unanswered++;
        units++;
        const p = parts[partOf(u)];
        p.total++; if (ok) p.correct++;
        const tid = ex.index.get(u.key)?.topic ?? "other";
        const t = topics.get(tid) ?? { correct: 0, total: 0 };
        t.total++; if (ok) t.correct++;
        topics.set(tid, t);
      }
    }
  }

  const scores = done.map((a) => Number(a.score ?? 0));
  const vn = await variantNames(db);
  const order = (id: string) => { const i = (TOPIC_IDS as readonly string[]).indexOf(id); return i < 0 ? 99 : i; };
  const topicList = [...topics.entries()]
    .map(([id, t]) => ({ id, label: topicLabel(id === "other" ? null : id), correct: t.correct, total: t.total, percent: pct(t.correct, t.total) }))
    .sort((a, b) => a.percent - b.percent || order(a.id) - order(b.id));

  const [daily] = await db.select({
    days: sql<number>`count(*) filter (where ${dailyTests.submittedAt} is not null)::int`,
    correct: sql<number>`coalesce(sum(${dailyTests.correct}) filter (where ${dailyTests.submittedAt} is not null), 0)::int`,
    total: sql<number>`coalesce(sum(${dailyTests.total}) filter (where ${dailyTests.submittedAt} is not null), 0)::int`,
  }).from(dailyTests).where(eq(dailyTests.userId, userId));
  const [practice] = await db.select({
    n: sql<number>`count(*)::int`,
    ok: sql<number>`count(*) filter (where ${practiceLog.correct})::int`,
  }).from(practiceLog).where(eq(practiceLog.userId, userId));
  const [streak, cards] = await Promise.all([streakOf(db, userId, now), cardsOverview(db, userId, now)]);

  return {
    exams: done.length,
    best: scores.length ? Math.max(...scores) : null,
    avg: scores.length ? Math.round((scores.reduce((s, x) => s + x, 0) / scores.length) * 10) / 10 : null,
    last: scores.at(-1) ?? null,
    first: scores[0] ?? null,
    trend: done.map((a) => ({ attemptId: a.id, score: Number(a.score ?? 0), level: a.level, at: a.at, variant: vn(a.variantId) })),
    parts: (Object.keys(parts) as Part[]).map((k) => ({ id: k, label: PART_LABEL[k], ...parts[k], percent: pct(parts[k].correct, parts[k].total) })),
    topics: topicList,
    unansweredPct: pct(unanswered, units),
    daily: { days: daily.days, percent: pct(daily.correct, daily.total), streakBest: streak.best, streak: streak.current },
    practice: { count: practice.n, percent: pct(practice.ok, practice.n) },
    cards: { learned: cards.learned, total: cards.total },
  };
}
