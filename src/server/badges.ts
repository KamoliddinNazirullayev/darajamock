import { and, asc, eq, isNull, ne, sql } from "drizzle-orm";
import { attempts, dailyTests, exams, practiceLog, ratingMedals, userBadges } from "@/db/schema";
import type { Db } from "./attempts";
import { cardsOverview } from "./cards";
import { notebookOverview, streakOf } from "./daily";
import { myAssignments } from "./teacher";
import { TILLA, award } from "./tilla";

/**
 * Yutuqlar: mavjud ma'lumotdan hisoblanadi (alohida hisoblagich yo'q), olingani user_badges ga yoziladi —
 * qachon olingani saqlanadi va yangi yutuq bir marta ko'rsatiladi. Olingan yutuq qaytarib olinmaydi
 * (masalan, kalit tuzatilib ball tushsa ham).
 */
export type BadgeStats = {
  exams: number; variants: number; variantsTotal: number; best: number; gain: number;
  streakBest: number; perfectDays: number; notebookCleared: number; cardsLearned: number; practice: number; homework: number;
  medals: number;
};

type Def = { id: string; emoji: string; title: string; desc: string; goal: (s: BadgeStats) => number; value: (s: BadgeStats) => number };

export const BADGES: Def[] = [
  { id: "first_exam", emoji: "🎯", title: "Birinchi qadam", desc: "Birinchi mock imtihonni yakunlang", goal: () => 1, value: (s) => s.exams },
  { id: "exams_5", emoji: "📚", title: "Tajriba", desc: "5 ta mock imtihon yakunlang", goal: () => 5, value: (s) => s.exams },
  { id: "all_variants", emoji: "🗺️", title: "Hamma variant", desc: "Barcha variantlarni kamida bir marta yeching", goal: (s) => Math.max(1, s.variantsTotal), value: (s) => s.variants },
  { id: "score_50", emoji: "🥉", title: "50+ ball", desc: "Imtihonda 50 va undan ko'p ball (taxminiy) oling", goal: () => 50, value: (s) => s.best },
  { id: "score_60", emoji: "🥈", title: "60+ ball", desc: "Imtihonda 60 va undan ko'p ball (taxminiy) oling", goal: () => 60, value: (s) => s.best },
  { id: "score_70", emoji: "🥇", title: "70+ ball", desc: "Imtihonda 70 va undan ko'p ball (taxminiy) oling", goal: () => 70, value: (s) => s.best },
  { id: "improver", emoji: "📈", title: "O'sish", desc: "Bitta variantni qayta topshirib, natijani 10 ballga oshiring", goal: () => 10, value: (s) => s.gain },
  { id: "streak_3", emoji: "🔥", title: "Uch kun", desc: "Kunlik testni 3 kun ketma-ket bajaring", goal: () => 3, value: (s) => s.streakBest },
  { id: "streak_7", emoji: "⚡", title: "Bir hafta", desc: "Kunlik testni 7 kun ketma-ket bajaring", goal: () => 7, value: (s) => s.streakBest },
  { id: "streak_30", emoji: "🏆", title: "Bir oy", desc: "Kunlik testni 30 kun ketma-ket bajaring", goal: () => 30, value: (s) => s.streakBest },
  { id: "daily_perfect", emoji: "💯", title: "Mukammal kun", desc: "Kunlik testda barcha savolga to'g'ri javob bering", goal: () => 1, value: (s) => s.perfectDays },
  { id: "notebook_10", emoji: "📕", title: "Xatolar ustida", desc: "Xatolar daftaridan 10 ta savolni o'zlashtiring", goal: () => 10, value: (s) => s.notebookCleared },
  { id: "cards_30", emoji: "📅", title: "Sanalar ustasi", desc: "30 ta sana kartochkasini o'rganing (4–5-quti)", goal: () => 30, value: (s) => s.cardsLearned },
  { id: "practice_50", emoji: "✍️", title: "Mashqchi", desc: "Mashq rejimida 50 ta savol yeching", goal: () => 50, value: (s) => s.practice },
  { id: "week_top", emoji: "🏅", title: "Hafta yetakchisi", desc: "Haftalik Tilla reytingida biror kesimda 1–3-o'rinni egallang", goal: () => 1, value: (s) => s.medals },
  { id: "homework_3", emoji: "✅", title: "Intizomli", desc: "3 ta uyga vazifani bajaring", goal: () => 3, value: (s) => s.homework },
];

export async function badgeStats(db: Db, userId: number, now = new Date()): Promise<BadgeStats> {
  const done = await db.select({ examId: attempts.examId, score: attempts.scaledScore }).from(attempts)
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "in_progress"))).orderBy(asc(attempts.id));
  const first = new Map<number, number>();
  let best = 0, gain = 0;
  for (const a of done) {
    const s = Number(a.score ?? 0);
    best = Math.max(best, s);
    if (!first.has(a.examId)) first.set(a.examId, s);
    else gain = Math.max(gain, s - first.get(a.examId)!);
  }
  const [{ variantsTotal }] = await db.select({ variantsTotal: sql<number>`count(*)::int` }).from(exams);
  const [{ perfectDays }] = await db.select({ perfectDays: sql<number>`count(*)::int` }).from(dailyTests)
    .where(and(eq(dailyTests.userId, userId), sql`${dailyTests.submittedAt} is not null and ${dailyTests.correct} = ${dailyTests.total}`));
  const [{ practice }] = await db.select({ practice: sql<number>`count(*)::int` }).from(practiceLog).where(eq(practiceLog.userId, userId));
  const [{ medals }] = await db.select({ medals: sql<number>`count(*)::int` }).from(ratingMedals).where(eq(ratingMedals.userId, userId));
  const [streak, nb, cards, tasks] = await Promise.all([
    streakOf(db, userId, now), notebookOverview(db, userId), cardsOverview(db, userId, now), myAssignments(db, userId, now),
  ]);
  return {
    exams: done.length, variants: first.size, variantsTotal, best, gain: Math.round(gain * 10) / 10,
    streakBest: streak.best, perfectDays, notebookCleared: nb.cleared, cardsLearned: cards.learned, practice, homework: tasks.filter((t) => t.done).length,
    medals: Number(medals),
  };
}

/** Hisoblaydi, yangilarini yozadi; ro'yxat (taraqqiyot bilan) va hali ko'rilmagan yangi yutuqlar. */
export async function badges(db: Db, userId: number, now = new Date()) {
  const stats = await badgeStats(db, userId, now);
  const reached = BADGES.filter((b) => b.value(stats) >= b.goal(stats)).map((b) => b.id);
  if (reached.length) {
    const fresh = await db.insert(userBadges).values(reached.map((badge) => ({ userId, badge, earnedAt: now }))).onConflictDoNothing()
      .returning({ badge: userBadges.badge });
    for (const f of fresh) await award(db, userId, "badge", f.badge, TILLA.badge, now);
  }
  const rows = await db.select().from(userBadges).where(eq(userBadges.userId, userId));
  const got = new Map(rows.map((r) => [r.badge, r]));
  const list = BADGES.map((b) => {
    const r = got.get(b.id);
    const goal = b.goal(stats);
    return {
      id: b.id, emoji: b.emoji, title: b.title, desc: b.desc,
      earned: !!r, earnedAt: r?.earnedAt ?? null,
      progress: Math.min(goal, Math.round(b.value(stats) * 10) / 10), goal,
    };
  });
  return {
    badges: list,
    earned: list.filter((b) => b.earned).length,
    total: list.length,
    fresh: list.filter((b) => b.earned && !got.get(b.id)!.seenAt).map((b) => b.id),
  };
}

export async function markBadgesSeen(db: Db, userId: number, now = new Date()) {
  await db.update(userBadges).set({ seenAt: now }).where(and(eq(userBadges.userId, userId), isNull(userBadges.seenAt)));
  return { ok: true };
}
