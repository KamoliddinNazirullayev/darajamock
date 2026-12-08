import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { mockAnswers, mockAttempts, mocks, users } from "@/db/schema";
import { competitionRanks, fitRasch, tScores } from "@/lib/rasch";
import { gradeUnits, levelFor, round1, SCALE_MAX, type AnswerMap } from "@/lib/scoring";
import { asLang, tr } from "@/lib/i18n";
import { ApiError, GRACE_SEC, loadExamRows, topicSummary, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { fanOut } from "./cron";
import { defer, notifyAdmins, sendStatus } from "./notify";

/**
 * Haftalik mock natijalari (3-bosqich).
 * Admin mock tugagach "Hisoblash" ni bosadi: barcha urinishlar baholanadi (55 birlik, har biri 0/1),
 * Rasch (JML) bo'yicha θ topiladi va T-ballga o'tkaziladi: 50 + 10·Z, 0..75 oralig'ida → daraja (LEVEL_THRESHOLDS).
 * Ishtirokchilar juda kam bo'lsa (< MIN_RASCH) — Rasch o'rniga oddiy taxminiy ball (to'g'ri/maks × 75).
 * Admin tekshirib "E'lon qilish" ni bosgach o'quvchilar natija, o'rin va reytingni ko'radi, botga xabar ketadi.
 * Natija TAXMINIY (rasmiy formula e'lon qilinmagan).
 */

/** Rasch uchun eng kam ishtirokchi; bundan kam bo'lsa — oddiy ball. */
export const MIN_RASCH = 5;
/** Bundan kam bo'lsa adminga "natija beqaror" ogohlantirishi. */
export const RELIABLE_N = 30;
const TOP = 50;

export type MockResultsMeta = {
  method: "rasch" | "raw";
  n: number;
  mean: number | null;
  sd: number | null;
  items: Array<{ key: string; label: string; p: number; b: number | null }>;
};

type MockRow = typeof mocks.$inferSelect;

async function loadMock(db: Db, mockId: number) {
  const [m] = await db.select().from(mocks).where(eq(mocks.id, mockId));
  if (!m) throw new ApiError(404, "Mock topilmadi");
  return m;
}

const SECTIONS = [
  { id: "test", name: "Test (1–32)", of: (no: number) => no <= 32 },
  { id: "block", name: "Moslash (33–35)", of: (no: number) => no >= 33 && no <= 35 },
  { id: "open", name: "Ochiq savollar (36–45)", of: (no: number) => no >= 36 },
] as const;

/** Barcha urinishlarni baholaydi va Rasch bo'yicha ball/o'rin yozadi. E'lon qilingach — qayta hisoblanmaydi. */
export async function computeMockResults(db: Db, mockId: number, now = new Date()) {
  const m = await loadMock(db, mockId);
  if (m.publishedAt) throw new ApiError(409, "Natijalar e'lon qilingan — qayta hisoblab bo'lmaydi");
  if (now.getTime() < m.endsAt.getTime() + GRACE_SEC * 1000) throw new ApiError(409, "Mock hali tugamagan");

  // vaqti o'tgan, yakunlanmagan urinishlar — "expired"
  await db.update(mockAttempts).set({ status: "expired", submittedAt: sql`${mockAttempts.deadlineAt}` })
    .where(and(eq(mockAttempts.mockId, mockId), eq(mockAttempts.status, "in_progress")));

  const rows = await loadExamRows(db, m.examId);
  const units = unitsFromRows(rows);
  const index = unitIndex(rows);
  const atts = await db.select().from(mockAttempts).where(eq(mockAttempts.mockId, mockId)).orderBy(asc(mockAttempts.id));
  const answers = atts.length ? await db.select().from(mockAnswers).where(inArray(mockAnswers.attemptId, atts.map((a) => a.id))) : [];
  const grades = atts.map((a) => {
    const map: AnswerMap = Object.fromEntries(answers.filter((x) => x.attemptId === a.id).map((x) => [x.unitKey, x.value]));
    return gradeUnits(units, map);
  });
  const X = grades.map((g) => g.units.map((u) => (u.correct ? 1 : 0)));
  const fit = atts.length >= MIN_RASCH ? fitRasch(X) : null;

  let scores: number[];
  let meta: MockResultsMeta;
  const pOf = (i: number) => (X.length ? Math.round((X.reduce((s, r) => s + r[i], 0) / X.length) * 100) : 0);
  if (fit) {
    const t = tScores(fit.theta);
    scores = t.scores.map((x) => Math.min(SCALE_MAX, Math.max(0, round1(x))));
    meta = {
      method: "rasch", n: atts.length, mean: Math.round(t.mean * 1000) / 1000, sd: Math.round(t.sd * 1000) / 1000,
      items: units.map((u, i) => ({ key: u.key, label: index.get(u.key)?.label ?? u.key, p: pOf(i), b: fit.b[i] === null ? null : Math.round(fit.b[i]! * 100) / 100 })),
    };
  } else {
    scores = grades.map((g) => g.scaled);
    meta = { method: "raw", n: atts.length, mean: null, sd: null, items: units.map((u, i) => ({ key: u.key, label: index.get(u.key)?.label ?? u.key, p: pOf(i), b: null })) };
  }
  const correct = grades.map((g) => g.units.filter((u) => u.correct).length);
  const ranks = competitionRanks(scores.map((s, i) => [s, correct[i]]));

  await db.transaction(async (tx) => {
    for (let i = 0; i < atts.length; i++) {
      await tx.update(mockAttempts).set({
        correct: correct[i], rawScore: grades[i].raw.toFixed(2), theta: fit ? fit.theta[i].toFixed(4) : null,
        score: scores[i].toFixed(1), level: levelFor(scores[i]), rank: ranks[i],
      }).where(eq(mockAttempts.id, atts[i].id));
    }
    await tx.update(mocks).set({ computedAt: now, results: meta }).where(eq(mocks.id, mockId));
  });
  return adminMockResults(db, mockId);
}

const nameOf = (u: { first: string | null; last: string | null; username: string | null; tg: number }) =>
  [u.first, u.last].filter(Boolean).join(" ") || (u.username ? `@${u.username}` : String(u.tg));

export type AdminMockResults = Awaited<ReturnType<typeof adminMockResults>>;

/** Admin: hisoblangan natijalar jadvali (ism, to'g'ri, θ, ball, daraja, o'rin) va savollar statistikasi. */
export async function adminMockResults(db: Db, mockId: number) {
  const m = await loadMock(db, mockId);
  const list = await db.select({ a: mockAttempts, first: users.firstName, last: users.lastName, username: users.username, tg: users.telegramId })
    .from(mockAttempts).innerJoin(users, eq(users.id, mockAttempts.userId))
    .where(eq(mockAttempts.mockId, mockId)).orderBy(asc(mockAttempts.rank), asc(mockAttempts.id));
  const meta = (m.results ?? null) as MockResultsMeta | null;
  return {
    mockId: m.id,
    title: m.title,
    endsAt: m.endsAt.toISOString(),
    computedAt: m.computedAt?.toISOString() ?? null,
    publishedAt: m.publishedAt?.toISOString() ?? null,
    method: meta?.method ?? null,
    n: list.length,
    reliableN: RELIABLE_N,
    minRasch: MIN_RASCH,
    mean: meta?.mean ?? null,
    sd: meta?.sd ?? null,
    // eng qiyin va eng oson savollar (to'g'ri yechganlar % bo'yicha)
    items: meta?.items ?? [],
    rows: list.map(({ a, ...u }) => ({
      attemptId: a.id, name: nameOf(u), status: a.status, rank: a.rank, correct: a.correct,
      raw: a.rawScore === null ? null : Number(a.rawScore), theta: a.theta === null ? null : Number(a.theta),
      score: a.score === null ? null : Number(a.score), level: a.level, notified: !!a.notifiedAt,
    })),
  };
}

/** E'lon qilish: o'quvchilar natijani ko'radi; har bir ishtirokchiga bot xabari (fonda). */
export async function publishMockResults(db: Db, mockId: number, now = new Date()) {
  const m = await loadMock(db, mockId);
  if (!m.computedAt) throw new ApiError(409, "Avval natijalarni hisoblang");
  if (!m.publishedAt) {
    await db.update(mocks).set({ publishedAt: now }).where(and(eq(mocks.id, mockId), isNull(mocks.publishedAt)));
    defer(() => notifyMockResults(db, mockId));
  }
  return adminMockResults(db, mockId);
}

/** Natija xabarlari (har biriga bir marta; `notified_at` UPDATE ichida). Bot sozlanmagan bo'lsa — hech narsa. */
export async function notifyMockResults(db: Db, mockId: number, opts: { pauseMs?: number; budgetMs?: number } = {}) {
  const m = await loadMock(db, mockId);
  if (!m.publishedAt) return { ok: 0, skipped: 0 };
  const list = await db.select({ id: mockAttempts.id, score: mockAttempts.score, level: mockAttempts.level, rank: mockAttempts.rank, tg: users.telegramId, lang: users.language })
    .from(mockAttempts).innerJoin(users, eq(users.id, mockAttempts.userId))
    .where(and(eq(mockAttempts.mockId, mockId), isNull(mockAttempts.notifiedAt), isNotNull(mockAttempts.score)));
  const n = (await db.select({ id: mockAttempts.id }).from(mockAttempts).where(eq(mockAttempts.mockId, mockId))).length;
  const res = await fanOut(list, async (x) => {
    const [claimed] = await db.update(mockAttempts).set({ notifiedAt: new Date() })
      .where(and(eq(mockAttempts.id, x.id), isNull(mockAttempts.notifiedAt))).returning({ id: mockAttempts.id });
    if (!claimed) return "ok";
    const L = (s: string, v?: Record<string, string | number>) => tr(asLang(x.lang), s, v);
    const st = await sendStatus(x.tg, [
      L("📊 «{t}» natijalari e'lon qilindi!", { t: m.title }),
      "",
      L("Ball: {s} / 75\nDaraja: {l}\nO'rin: {r} / {n}", { s: Number(x.score), l: x.level ?? "—", r: x.rank ?? "—", n }),
      "",
      L("Taxminiy natija: Rasch modeli bo'yicha, barcha ishtirokchilar javoblari asosida. Batafsil tahlil va reyting — ilovada."),
    ].join("\n"));
    if (st === "error" || st === "off") await db.update(mockAttempts).set({ notifiedAt: null }).where(eq(mockAttempts.id, x.id));
    return st;
  }, { minMs: opts.pauseMs ?? 1000, deadline: Date.now() + (opts.budgetMs ?? 45_000) });
  if (res.skipped) await notifyAdmins(`⚠️ Mock natijasi: ${res.skipped} ta xabar vaqt yetmagani uchun yuborilmadi. Admin sahifasida "Xabarlarni qayta yuborish" ni bosing.`);
  return res;
}

// ---------------- o'quvchi ----------------
async function myAttempt(db: Db, userId: number, m: MockRow) {
  const [a] = await db.select().from(mockAttempts).where(and(eq(mockAttempts.mockId, m.id), eq(mockAttempts.userId, userId)));
  if (!a) throw new ApiError(404, "Siz bu mockda qatnashmagansiz");
  if (!m.publishedAt || a.score === null) throw new ApiError(409, "Natijalar hali e'lon qilinmagan");
  return a;
}

async function participants(db: Db, mockId: number) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(mockAttempts).where(eq(mockAttempts.mockId, mockId));
  return n;
}

/** O'quvchining natijasi: ball, daraja, o'rin, bo'limlar, mavzular va javoblar tahlili (e'lon qilingandan keyin). */
export async function myMockResult(db: Db, userId: number, mockId: number) {
  const m = await loadMock(db, mockId);
  const a = await myAttempt(db, userId, m);
  const n = await participants(db, mockId);
  const [{ below }] = await db.select({ below: sql<number>`count(*)::int` }).from(mockAttempts)
    .where(and(eq(mockAttempts.mockId, mockId), sql`${mockAttempts.score} < ${a.score}`));
  const rows = await loadExamRows(db, m.examId);
  const units = unitsFromRows(rows);
  const index = unitIndex(rows);
  const saved = await db.select().from(mockAnswers).where(eq(mockAnswers.attemptId, a.id));
  const grade = gradeUnits(units, Object.fromEntries(saved.map((s) => [s.unitKey, s.value])));
  const unitDtos = grade.units.map((r, i) => {
    const u = units[i];
    return {
      key: r.key, no: r.no, label: index.get(r.key)?.label ?? String(r.no), topic: index.get(r.key)?.topic ?? null,
      points: r.points, awarded: r.awarded, correct: r.correct, given: r.given,
      expected: u.kind === "choice" ? u.correct : u.part.accepted[0],
    };
  });
  const meta = (m.results ?? null) as MockResultsMeta | null;
  return {
    mockId: m.id,
    title: m.title,
    startsAt: m.startsAt.toISOString(),
    publishedAt: m.publishedAt!.toISOString(),
    method: meta?.method ?? "raw",
    score: Number(a.score),
    level: a.level,
    rank: a.rank,
    participants: n,
    /** sizdan past ball olganlar ulushi, % */
    percentile: n > 1 ? Math.round((below / (n - 1)) * 100) : 100,
    correct: a.correct ?? 0,
    total: units.length,
    disclaimer: "Taxminiy natija: Rasch modeli bo'yicha, ishtirokchilar javoblari asosida hisoblangan.",
    sections: SECTIONS.map((s) => {
      const us = unitDtos.filter((u) => s.of(u.no));
      return { id: s.id, name: s.name, correct: us.filter((u) => u.correct).length, total: us.length };
    }).filter((s) => s.total > 0),
    topics: topicSummary(unitDtos),
    units: unitDtos,
  };
}

/** Mock reytingi: top-50 + o'zingiz. Ism `show_in_rating` bo'yicha (o'chirgan — "Ishtirokchi", rasmsiz). */
export async function mockRating(db: Db, userId: number, mockId: number) {
  const m = await loadMock(db, mockId);
  const mine = await myAttempt(db, userId, m);
  const list = await db.select({ a: mockAttempts, first: users.firstName, last: users.lastName, username: users.username, tg: users.telegramId, show: users.showInRating, photo: users.photoUrl })
    .from(mockAttempts).innerJoin(users, eq(users.id, mockAttempts.userId))
    .where(eq(mockAttempts.mockId, mockId)).orderBy(asc(mockAttempts.rank), asc(mockAttempts.id));
  const row = (x: (typeof list)[number]) => ({
    rank: x.a.rank ?? 0,
    name: x.show || x.a.userId === userId ? nameOf(x) : null,
    photo: x.show ? x.photo : null,
    score: Number(x.a.score),
    level: x.a.level,
    me: x.a.userId === userId,
  });
  const top = list.slice(0, TOP).map(row);
  const me = list.find((x) => x.a.id === mine.id)!;
  return { mockId: m.id, title: m.title, participants: list.length, top, me: row(me) };
}

/** O'quvchi qatnashgan va natijasi e'lon qilingan mocklar (yangisi birinchi). */
export async function myMockResults(db: Db, userId: number) {
  const list = await db.select({ m: mocks, a: mockAttempts }).from(mockAttempts).innerJoin(mocks, eq(mocks.id, mockAttempts.mockId))
    .where(and(eq(mockAttempts.userId, userId), isNotNull(mocks.publishedAt), isNotNull(mockAttempts.score)))
    .orderBy(desc(mocks.startsAt));
  const counts = list.length
    ? await db.select({ id: mockAttempts.mockId, n: sql<number>`count(*)::int` }).from(mockAttempts)
      .where(inArray(mockAttempts.mockId, list.map((x) => x.m.id))).groupBy(mockAttempts.mockId)
    : [];
  return list.map(({ m, a }) => ({
    mockId: m.id, title: m.title, startsAt: m.startsAt.toISOString(),
    score: Number(a.score), level: a.level, rank: a.rank, participants: counts.find((c) => c.id === m.id)?.n ?? 0,
  }));
}
