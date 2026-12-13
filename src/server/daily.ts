import { and, asc, desc, eq, gte, inArray, isNull, ne, sql } from "drizzle-orm";
import { answers, attempts, dailyTests, exams, notebook, questions, users } from "@/db/schema";
import { gradeUnits } from "@/lib/scoring";
import { topicLabel, TOPIC_IDS } from "@/lib/topics";
import { ApiError, GRACE_SEC, loadExamRows, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { activeVariants, assertNotActive } from "./guard";
import { TILLA, award } from "./tilla";
import { asLang, tr } from "@/lib/i18n";

/**
 * Kundalik o'qish: xatolar daftari, kunlik mini-test (10 savol / 15 daqiqa), streak.
 * Kalit faqat javob berilgandan keyin (tekshiruv/yakun) qaytadi.
 */

export const DAILY_SIZE = 10;
export const DAILY_MINUTES = 15;
export const CLEAR_AFTER = 2; // daftardan chiqish uchun ketma-ket to'g'ri javoblar

/** Toshkent bo'yicha sana: YYYY-MM-DD */
export function tashkentDay(d: Date) {
  return new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
}
const dayBefore = (day: string, n = 1) => new Date(Date.parse(day + "T00:00:00Z") - n * 86400_000).toISOString().slice(0, 10);

type Row = typeof questions.$inferSelect;
export const CLOSED = new Set(["single", "chronology", "matching", "table_fill", "table_select", "image", "venn"]);

export async function questionRow(db: Db, variantId: string, label: string) {
  const [r] = await db
    .select({ q: questions })
    .from(questions)
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(and(eq(exams.variantId, variantId), eq(questions.label, label)));
  return r?.q ?? null;
}

export const publicQ = (variantId: string, r: Row) => ({ variantId, position: r.position, label: r.label, type: r.type, payload: r.payload });

/** Bitta savolga berilgan javoblarni baholaydi (kalitlar: savol birliklari, masalan "36a"). */
export function gradeQuestion(r: Row, given: Record<string, unknown>) {
  const units = unitsFromRows([r]);
  const map: Record<string, string> = {};
  for (const u of units) {
    const v = given[u.key];
    if (typeof v === "string" && v.trim()) map[u.key] = v.slice(0, 200);
  }
  const g = gradeUnits(units, map);
  return {
    allCorrect: g.units.every((u) => u.correct),
    units: g.units.map((x, i) => {
      const u = units[i];
      return { key: x.key, given: x.given, correct: x.correct, expected: u.kind === "choice" ? u.correct : u.part.accepted[0] };
    }),
    explanation: r.verified ? r.explanation : null,
  };
}

// ---------------- Xatolar daftari ----------------

/** Savolni daftarga qo'shadi yoki qayta ochadi (xato javob). */
export async function addMistake(db: Db, userId: number, variantId: string, label: string, topic: string | null, now = new Date()) {
  await db
    .insert(notebook)
    .values({ userId, variantId, label, topic, addedAt: now, lastSeenAt: now })
    .onConflictDoUpdate({
      target: [notebook.userId, notebook.variantId, notebook.label],
      set: { streak: 0, clearedAt: null, misses: sql`${notebook.misses} + 1`, lastSeenAt: now },
    });
}

/** Yakunlangan urinishdagi xato/javobsiz savollarni daftarga qo'shadi (idempotent emas: misses ortadi — faqat bir marta chaqiring). */
export async function addAttemptMistakes(db: Db, attemptId: number, now = new Date()) {
  const [a] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  if (!a || a.status === "in_progress") return 0;
  const [exam] = await db.select({ v: exams.variantId }).from(exams).where(eq(exams.id, a.examId));
  const rows = await loadExamRows(db, a.examId);
  const idx = unitIndex(rows);
  const saved = await db.select().from(answers).where(eq(answers.attemptId, a.id));
  const ok = new Map(saved.map((s) => [s.unitKey, !!s.isCorrect]));
  const wrong = new Map<string, string | null>();
  for (const u of unitsFromRows(rows)) {
    if (ok.get(u.key)) continue;
    const m = idx.get(u.key);
    if (m) wrong.set(m.label, m.topic);
  }
  for (const [label, topic] of wrong) await addMistake(db, a.userId, exam.v, label, topic, now);
  return wrong.size;
}

export async function notebookOverview(db: Db, userId: number) {
  const items = await db
    .select()
    .from(notebook)
    .where(and(eq(notebook.userId, userId), isNull(notebook.clearedAt)))
    .orderBy(desc(notebook.misses), asc(notebook.addedAt));
  const byTopic = new Map<string, number>();
  for (const i of items) byTopic.set(i.topic ?? "other", (byTopic.get(i.topic ?? "other") ?? 0) + 1);
  const order = (id: string) => { const i = (TOPIC_IDS as readonly string[]).indexOf(id); return i < 0 ? 99 : i; };
  const [{ cleared }] = await db
    .select({ cleared: sql<number>`count(*)::int` })
    .from(notebook)
    .where(and(eq(notebook.userId, userId), sql`${notebook.clearedAt} is not null`));
  return {
    count: items.length,
    cleared,
    topics: [...byTopic.entries()].map(([id, n]) => ({ id, label: topicLabel(id), count: n })).sort((a, b) => order(a.id) - order(b.id)),
    items: items.map((i) => ({ variantId: i.variantId, label: i.label, topic: i.topic, streak: i.streak, misses: i.misses })),
  };
}

/** Takrorlash uchun savollar (kalitsiz). */
export async function notebookQuestions(db: Db, userId: number, topic: string | null, limit = 20, now = new Date()) {
  const active = await activeVariants(db, userId, now);
  const items = (await db
    .select()
    .from(notebook)
    .where(and(eq(notebook.userId, userId), isNull(notebook.clearedAt), topic ? eq(notebook.topic, topic) : undefined))
    .orderBy(asc(notebook.lastSeenAt)))
    .filter((i) => !active.has(i.variantId))
    .slice(0, limit);
  const out = [];
  for (const i of items) {
    const r = await questionRow(db, i.variantId, i.label);
    if (r) out.push({ ...publicQ(i.variantId, r), streak: i.streak });
  }
  return out;
}

/** Daftardagi savolni tekshiradi: to'g'ri — streak+1 (2 ga yetsa chiqadi), xato — 0. */
export async function notebookCheck(db: Db, userId: number, variantId: unknown, label: unknown, given: unknown, now = new Date()) {
  if (typeof variantId !== "string" || typeof label !== "string" || !given || typeof given !== "object") throw new ApiError(400, "variantId, label va answers kerak");
  const [item] = await db.select().from(notebook).where(and(eq(notebook.userId, userId), eq(notebook.variantId, variantId), eq(notebook.label, label)));
  if (!item) throw new ApiError(404, "Savol daftarda yo'q");
  await assertNotActive(db, userId, variantId, now);
  const r = await questionRow(db, variantId, label);
  if (!r) throw new ApiError(404, "Savol topilmadi");
  const g = gradeQuestion(r, given as Record<string, unknown>);
  if (!g.units.some((u) => u.given)) throw new ApiError(400, "Avval javob bering");
  const streak = g.allCorrect ? item.streak + 1 : 0;
  const cleared = streak >= CLEAR_AFTER;
  await db
    .update(notebook)
    .set({ streak, lastSeenAt: now, clearedAt: cleared ? now : null, misses: g.allCorrect ? item.misses : item.misses + 1 })
    .where(eq(notebook.id, item.id));
  if (cleared) await award(db, userId, "notebook", `${item.id}:${tashkentDay(now)}`, TILLA.notebook, now);
  return { ...g, streak, cleared, need: Math.max(0, CLEAR_AFTER - streak) };
}

// ---------------- Kunlik mini-test ----------------

/** 10 ta savol tanlaydi: daftardan (≤5), zaif mavzulardan (≤3), qolgani tasodifiy; oxirgi 7 kun takrorlanmaydi. Faqat yopiq turlar. */
export async function pickDailyItems(db: Db, userId: number, today: string, rand = Math.random, now = new Date()) {
  const active = await activeVariants(db, userId, now);
  const recent = await db.select({ items: dailyTests.items }).from(dailyTests)
    .where(and(eq(dailyTests.userId, userId), gte(dailyTests.day, dayBefore(today, 7))));
  const seen = new Set(recent.flatMap((r) => (r.items as Array<{ variantId: string; label: string }>).map((i) => `${i.variantId}:${i.label}`)));
  const pool = (await db.select({ v: exams.variantId, q: questions }).from(questions).innerJoin(exams, eq(exams.id, questions.examId)).where(ne(exams.status, "draft")))
    .filter((x) => CLOSED.has(x.q.type) && !active.has(x.v));
  const key = (v: string, l: string) => `${v}:${l}`;
  const byKey = new Map(pool.map((x) => [key(x.v, x.q.label), x]));
  const chosen: Array<{ variantId: string; label: string }> = [];
  const take = (v: string, l: string) => {
    const k = key(v, l);
    if (chosen.length >= DAILY_SIZE || seen.has(k) || !byKey.has(k) || chosen.some((c) => key(c.variantId, c.label) === k)) return;
    chosen.push({ variantId: v, label: l });
  };
  const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const nb = await db.select().from(notebook).where(and(eq(notebook.userId, userId), isNull(notebook.clearedAt)));
  for (const n of shuffle(nb).slice(0, 8)) { if (chosen.length >= 5) break; take(n.variantId, n.label); }

  const weak = [...nb.reduce((m, n) => m.set(n.topic ?? "", (m.get(n.topic ?? "") ?? 0) + n.misses), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).map(([t]) => t).filter(Boolean);
  const target = chosen.length + 3;
  for (const t of weak) for (const x of shuffle(pool.filter((p) => (p.q.payload as any).topic === t))) { if (chosen.length >= target) break; take(x.v, x.q.label); }

  for (const x of shuffle([...pool])) take(x.v, x.q.label);
  // juda kam savol qolgan bo'lsa (hammasi ko'rilgan) — takrorlarga ruxsat
  if (chosen.length < DAILY_SIZE) { seen.clear(); for (const x of shuffle([...pool])) take(x.v, x.q.label); }
  return shuffle(chosen);
}

async function dailyState(db: Db, t: typeof dailyTests.$inferSelect, now: Date) {
  const items = t.items as Array<{ variantId: string; label: string }>;
  const qs = [];
  for (const [i, it] of items.entries()) {
    const r = await questionRow(db, it.variantId, it.label);
    if (r) qs.push({ index: i, ...publicQ(it.variantId, r) });
  }
  return {
    id: t.id,
    day: t.day,
    status: t.submittedAt ? "submitted" : "in_progress",
    secondsLeft: Math.max(0, Math.floor((t.deadlineAt.getTime() - now.getTime()) / 1000)),
    questions: qs,
    answers: t.answers as Record<string, string>,
  };
}

/** Bugungi testni boshlaydi yoki davom ettiradi. */
export async function startDaily(db: Db, userId: number, now = new Date(), rand = Math.random) {
  const day = tashkentDay(now);
  let [t] = await db.select().from(dailyTests).where(and(eq(dailyTests.userId, userId), eq(dailyTests.day, day)));
  if (!t) {
    const items = await pickDailyItems(db, userId, day, rand, now);
    if (!items.length) throw new ApiError(404, "Savollar topilmadi");
    [t] = await db
      .insert(dailyTests)
      .values({ userId, day, items, startedAt: now, deadlineAt: new Date(now.getTime() + DAILY_MINUTES * 60_000), total: items.length })
      .onConflictDoNothing()
      .returning();
    if (!t) [t] = await db.select().from(dailyTests).where(and(eq(dailyTests.userId, userId), eq(dailyTests.day, day)));
  }
  if (t.submittedAt) return { ...(await dailyState(db, t, now)), result: await maskActive(db, userId, await dailyResult(db, t), now) };
  return await dailyState(db, t, now);
}

/** Javob saqlash: savol indeksi + birlik kaliti (yopiq turlarda = yorliq). Muddatdan keyin qabul qilinmaydi. */
export async function saveDailyAnswer(db: Db, userId: number, index: unknown, value: unknown, now = new Date()) {
  const day = tashkentDay(now);
  const [t] = await db.select().from(dailyTests).where(and(eq(dailyTests.userId, userId), eq(dailyTests.day, day)));
  if (!t) throw new ApiError(404, "Bugungi test boshlanmagan");
  if (t.submittedAt) throw new ApiError(409, "Test yakunlangan");
  if (now.getTime() > t.deadlineAt.getTime() + GRACE_SEC * 1000) throw new ApiError(409, "Vaqt tugadi");
  const i = Number(index);
  const items = t.items as unknown[];
  if (!Number.isInteger(i) || i < 0 || i >= items.length) throw new ApiError(400, "Noto'g'ri savol");
  const v = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (v && !["A", "B", "C", "D"].includes(v)) throw new ApiError(400, "Noto'g'ri variant");
  const next = { ...(t.answers as Record<string, string>) };
  if (v) next[String(i)] = v; else delete next[String(i)];
  await db.update(dailyTests).set({ answers: next }).where(eq(dailyTests.id, t.id));
  return { ok: true };
}

/** Kunlik test tahlili: hozir yechilayotgan variant savollarida to'g'ri javob va izoh imtihon tugaguncha yashiriladi. */
export async function maskActive<T extends { items: Array<{ variantId: string; expected: string | null; explanation: string | null }> }>(db: Db, userId: number, res: T, now: Date): Promise<T> {
  const active = await activeVariants(db, userId, now);
  if (!active.size) return res;
  return { ...res, items: res.items.map((it) => (active.has(it.variantId) ? { ...it, expected: null, explanation: null } : it)) };
}

async function dailyResult(db: Db, t: typeof dailyTests.$inferSelect) {
  const items = t.items as Array<{ variantId: string; label: string }>;
  const given = t.answers as Record<string, string>;
  const out = [];
  let correct = 0;
  for (const [i, it] of items.entries()) {
    const r = await questionRow(db, it.variantId, it.label);
    if (!r) continue;
    const g = gradeQuestion(r, given[String(i)] ? { [r.label]: given[String(i)] } : {});
    if (g.allCorrect) correct++;
    out.push({ index: i, variantId: it.variantId, label: it.label, topic: (r.payload as any).topic ?? null, correct: g.allCorrect, given: given[String(i)] ?? null, expected: g.units[0]?.expected ?? null, explanation: g.explanation });
  }
  return { correct, total: items.length, items: out };
}

/** Yakunlash: baholaydi, xatolarni daftarga qo'shadi. Qayta chaqirish xavfsiz. */
export async function submitDaily(db: Db, userId: number, now = new Date()) {
  const day = tashkentDay(now);
  const [t] = await db.select().from(dailyTests).where(and(eq(dailyTests.userId, userId), eq(dailyTests.day, day)));
  if (!t) throw new ApiError(404, "Bugungi test boshlanmagan");
  const res = await dailyResult(db, t);
  if (!t.submittedAt) {
    const at = now.getTime() > t.deadlineAt.getTime() + GRACE_SEC * 1000 ? t.deadlineAt : now;
    const upd = await db.update(dailyTests).set({ submittedAt: at, correct: res.correct })
      .where(and(eq(dailyTests.id, t.id), isNull(dailyTests.submittedAt))).returning({ id: dailyTests.id });
    if (upd.length) {
      for (const it of res.items) if (!it.correct) await addMistake(db, userId, it.variantId, it.label, it.topic, now);
      await award(db, userId, "daily", day, TILLA.daily, now);
      await award(db, userId, "daily_correct", day, res.correct * TILLA.dailyCorrect, now);
      const st = await streakOf(db, userId, now);
      if (st.doneToday && st.current > 0 && st.current % 7 === 0) await award(db, userId, "streak7", day, TILLA.streak7, now);
      if (st.doneToday && st.current > 0 && st.current % 30 === 0) await award(db, userId, "streak30", day, TILLA.streak30, now);
    }
  }
  return { ...(await maskActive(db, userId, res, now)), streak: await streakOf(db, userId, now) };
}

/** Streak: yakunlangan kunlik testlar ketma-ketligi (bugun yoki kecha bilan tugasa — davom etmoqda). */
export async function streakOf(db: Db, userId: number, now = new Date()) {
  const rows = await db.select({ day: dailyTests.day }).from(dailyTests)
    .where(and(eq(dailyTests.userId, userId), sql`${dailyTests.submittedAt} is not null`)).orderBy(asc(dailyTests.day));
  const days = rows.map((r) => r.day);
  const set = new Set(days);
  let best = 0, run = 0, prev: string | null = null;
  for (const d of days) { run = prev && dayBefore(d) === prev ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const today = tashkentDay(now);
  let cur = 0;
  let d = set.has(today) ? today : dayBefore(today);
  while (set.has(d)) { cur++; d = dayBefore(d); }
  return { current: cur, best, doneToday: set.has(today) };
}

export async function dailyOverview(db: Db, userId: number, now = new Date()) {
  const day = tashkentDay(now);
  const [t] = await db.select().from(dailyTests).where(and(eq(dailyTests.userId, userId), eq(dailyTests.day, day)));
  const last = await db.select({ day: dailyTests.day, correct: dailyTests.correct, total: dailyTests.total }).from(dailyTests)
    .where(and(eq(dailyTests.userId, userId), sql`${dailyTests.submittedAt} is not null`)).orderBy(desc(dailyTests.day)).limit(7);
  const [u] = await db.select({ r: users.dailyReminder }).from(users).where(eq(users.id, userId));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(notebook).where(and(eq(notebook.userId, userId), isNull(notebook.clearedAt)));
  return {
    today: t ? { status: t.submittedAt ? "submitted" : now > t.deadlineAt ? "expired" : "in_progress", correct: t.correct, total: t.total } : null,
    streak: await streakOf(db, userId, now),
    last,
    reminder: u?.r ?? true,
    notebook: n,
  };
}

export async function setReminder(db: Db, userId: number, on: unknown) {
  if (typeof on !== "boolean") throw new ApiError(400, "on true/false bo'lishi kerak");
  await db.update(users).set({ dailyReminder: on }).where(eq(users.id, userId));
  return { reminder: on };
}

/** Eslatma oluvchilar: ro'yxatdan o'tgan, eslatma yoqilgan, oxirgi 14 kunda faol, bugun test qilmagan. */
export async function reminderRecipients(db: Db, now = new Date()) {
  const today = tashkentDay(now);
  const since = new Date(now.getTime() - 14 * 86400_000);
  const active = await db
    .select({ id: users.id, tg: users.telegramId, name: users.fullName, first: users.firstName, lang: users.language })
    .from(users)
    .where(and(eq(users.dailyReminder, true), sql`${users.registeredAt} is not null`,
      sql`(exists (select 1 from ${attempts} where ${attempts.userId} = ${users.id} and ${attempts.startedAt} > ${since.toISOString()}) or exists (select 1 from ${dailyTests} where ${dailyTests.userId} = ${users.id} and ${dailyTests.day} >= ${dayBefore(today, 14)}))`));
  if (!active.length) return [];
  const done = new Set((await db.select({ u: dailyTests.userId }).from(dailyTests)
    .where(and(eq(dailyTests.day, today), inArray(dailyTests.userId, active.map((a) => a.id))))).map((r) => r.u));
  const out = [];
  for (const a of active) {
    if (done.has(a.id)) continue;
    const s = await streakOf(db, a.id, now);
    const name = (a.name ?? a.first ?? "").split(" ")[0];
    out.push({
      userId: a.id,
      telegramId: a.tg,
      text: s.current > 0
        ? `🔥 ${name ? name + ", " : ""}` + tr(asLang(a.lang), "{n} kunlik seriyangizni uzmang! Bugungi kunlik test (10 savol, 15 daqiqa) sizni kutmoqda.", { n: s.current })
        : `📚 ${name ? name + ", " : ""}` + tr(asLang(a.lang), "bugungi kunlik test tayyor: 10 savol, 15 daqiqa. Har kuni bitta — natija o'sadi.\n\nEslatmani profilda o'chirish mumkin."),
    });
  }
  return out;
}
