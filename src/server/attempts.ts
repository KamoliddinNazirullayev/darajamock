import { langFromCode } from "@/lib/i18n";
import { and, asc, desc, eq, lt, ne, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { answers, attempts, exams, questions, users } from "@/db/schema";
import { gradeUnits, type AnswerMap } from "@/lib/scoring";
import { unitsFromRows } from "./units";
import type { Unit } from "@/lib/exam-schema";
import { topicLabel, TOPIC_IDS } from "@/lib/topics";
import { addAttemptMistakes } from "./daily";
import { track } from "./monitor";
import { TILLA, award, levelDiamonds } from "./tilla";
import { variantNames } from "./variants";

export type Db = PgDatabase<PgQueryResultHKT>;

/** Deadline dan keyin javob qabul qilishda tarmoq kechikishi uchun imkon (soniya). */
export const GRACE_SEC = 5;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type TgProfile = { id: number; username?: string; first_name?: string; last_name?: string; language_code?: string; photo_url?: string };

/** Telegram ma'lumotlarini yangilaydi. last_name/photo_url faqat kelganda yoziladi (bot update'larida bo'lmaydi). */
export async function upsertUser(db: Db, tg: TgProfile) {
  const photo = typeof tg.photo_url === "string" && /^https:\/\//.test(tg.photo_url) ? tg.photo_url : undefined;
  const set: Record<string, unknown> = { username: tg.username ?? null, firstName: tg.first_name ?? null };
  if (tg.last_name !== undefined) set.lastName = tg.last_name;
  if (photo) set.photoUrl = photo;
  const [u] = await db
    .insert(users)
    .values({ telegramId: tg.id, username: tg.username ?? null, firstName: tg.first_name ?? null, lastName: tg.last_name ?? null, photoUrl: photo ?? null, language: langFromCode(tg.language_code) })
    .onConflictDoUpdate({ target: users.telegramId, set })
    .returning();
  return u;
}

/** Birlik kaliti -> savol yorlig'i va mavzusi ("36a" -> "36", "34" -> "33-35"). */
export function unitIndex(rows: Array<{ label: string; type: string; payload: unknown }>) {
  const map = new Map<string, { label: string; topic: string | null }>();
  for (const r of rows) {
    const p = r.payload as Record<string, any>;
    const topic = (p.topic as string | undefined) ?? null;
    if (r.type === "open") for (const part of p.parts) map.set(`${r.label}${part.label}`, { label: r.label, topic });
    else if (r.type === "block_matching") for (const sub of p.questions) map.set(String(sub.no), { label: r.label, topic });
    else map.set(r.label, { label: r.label, topic });
  }
  return map;
}

type QuestionRow = typeof questions.$inferSelect;
const examRowsCache = new WeakMap<object, Map<number, { fp: string; rows: QuestionRow[] }>>();

/**
 * Variant savollari (kalit bilan). Trafikni tejash uchun jarayon xotirasida keshlanadi: har chaqiruvda bazadan
 * faqat barmoq izi (md5, 32 bayt) olinadi — savol, kalit yoki ball o'zgarsa (panel, import), iz o'zgaradi va
 * qatorlar qayta yuklanadi. Shuning uchun kesh hech qachon eskirmaydi. Chaqiruvchiga nusxa beriladi.
 */
export async function loadExamRows(db: Db, examId: number): Promise<QuestionRow[]> {
  const [{ fp }] = await db
    .select({ fp: sql<string>`md5(coalesce(string_agg(${questions}::text, '|' order by ${questions.position}, ${questions.id}), ''))` })
    .from(questions)
    .where(eq(questions.examId, examId));
  let byExam = examRowsCache.get(db);
  if (!byExam) examRowsCache.set(db, (byExam = new Map()));
  const hit = byExam.get(examId);
  if (hit && hit.fp === fp) return structuredClone(hit.rows);
  const rows = await db.select().from(questions).where(eq(questions.examId, examId)).orderBy(asc(questions.position));
  byExam.set(examId, { fp, rows });
  return structuredClone(rows);
}

async function loadAttempt(db: Db, attemptId: number, userId: number) {
  const [a] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  if (!a || a.userId !== userId) throw new ApiError(404, "Urinish topilmadi");
  return a;
}

/** Muddati o'tgan urinishni avtomatik yakunlaydi (lazy expiry). */
async function expireIfNeeded<T extends { id: number; userId: number; status: string; deadlineAt: Date }>(
  db: Db,
  a: T,
  now: Date,
): Promise<boolean> {
  if (a.status === "in_progress" && now.getTime() > a.deadlineAt.getTime() + GRACE_SEC * 1000) {
    await finalize(db, a.id, "expired", a.deadlineAt);
    return true;
  }
  return false;
}

export async function startAttempt(db: Db, userId: number, variantId: string, now = new Date()) {
  const [exam] = await db.select().from(exams).where(eq(exams.variantId, variantId));
  if (!exam || exam.status === "draft") throw new ApiError(404, "Imtihon topilmadi");

  const open = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.examId, exam.id), eq(attempts.status, "in_progress")));
  for (const a of open) {
    if (!(await expireIfNeeded(db, a, now))) return { attemptId: a.id, resumed: true, deadlineAt: a.deadlineAt };
  }

  const deadlineAt = new Date(now.getTime() + exam.durationMin * 60_000);
  const [created] = await db
    .insert(attempts)
    .values({ userId, examId: exam.id, startedAt: now, deadlineAt })
    .returning();
  return { attemptId: created.id, resumed: false, deadlineAt };
}

/** Imtihon holati: talabaga ko'rinadigan savollar (kalitsiz), saqlangan javoblar, qolgan vaqt. */
export async function getAttemptState(db: Db, userId: number, attemptId: number, now = new Date()) {
  let a = await loadAttempt(db, attemptId, userId);
  if (await expireIfNeeded(db, a, now)) a = await loadAttempt(db, attemptId, userId);

  const [exam] = await db.select().from(exams).where(eq(exams.id, a.examId));
  const rows = await loadExamRows(db, a.examId);
  const saved = await db.select().from(answers).where(eq(answers.attemptId, a.id));
  return {
    attemptId: a.id,
    variantId: exam.variantId,
    variantName: (await variantNames(db))(exam.variantId),
    status: a.status,
    title: exam.title,
    durationMin: exam.durationMin,
    deadlineAt: a.deadlineAt,
    serverNow: now,
    secondsLeft: Math.max(0, Math.floor((a.deadlineAt.getTime() - now.getTime()) / 1000)),
    questions: rows.map((r) => ({ position: r.position, label: r.label, type: r.type, payload: r.payload })),
    answers: Object.fromEntries(saved.map((s) => [s.unitKey, s.value])) as AnswerMap,
    marked: (a.marked as string[]) ?? [],
  };
}

/** Savolni "keyin qaytaman" deb belgilash/olib tashlash (faqat davom etayotgan imtihonda). */
export async function setMarked(db: Db, userId: number, attemptId: number, label: unknown, on: unknown, now = new Date()) {
  const a = await loadAttempt(db, attemptId, userId);
  if (a.status !== "in_progress") throw new ApiError(409, "Imtihon yakunlangan");
  if (await expireIfNeeded(db, a, now)) throw new ApiError(409, "Vaqt tugadi");
  if (typeof label !== "string" || typeof on !== "boolean") throw new ApiError(400, "label va on kerak");
  const rows = await loadExamRows(db, a.examId);
  if (!rows.some((r) => r.label === label)) throw new ApiError(400, "Noma'lum topshiriq");
  const cur = new Set((a.marked as string[]) ?? []);
  if (on) cur.add(label); else cur.delete(label);
  const order = new Map(rows.map((r) => [r.label, r.position]));
  const marked = [...cur].sort((x, y) => (order.get(x) ?? 0) - (order.get(y) ?? 0));
  await db.update(attempts).set({ marked }).where(eq(attempts.id, a.id));
  return { marked };
}

export function validateValue(unit: Unit, value: string): string {
  if (unit.kind === "choice") {
    const v = value.trim().toUpperCase();
    if (v && !unit.choices.includes(v)) throw new ApiError(400, "Noto'g'ri variant");
    return v;
  }
  const v = value.trim();
  if (v.length > 200) throw new ApiError(400, "Javob juda uzun");
  return v;
}

export async function saveAnswer(db: Db, userId: number, attemptId: number, unitKey: string, value: string, now = new Date()) {
  const a = await loadAttempt(db, attemptId, userId);
  if (a.status !== "in_progress") throw new ApiError(409, "Imtihon yakunlangan");
  if (await expireIfNeeded(db, a, now)) throw new ApiError(409, "Vaqt tugadi");

  const unit = unitsFromRows(await loadExamRows(db, a.examId)).find((u) => u.key === unitKey);
  if (!unit) throw new ApiError(400, "Noma'lum topshiriq");
  const clean = validateValue(unit, value);

  if (clean === "") {
    await db.delete(answers).where(and(eq(answers.attemptId, a.id), eq(answers.unitKey, unitKey)));
  } else {
    await db
      .insert(answers)
      .values({ attemptId: a.id, unitKey, value: clean, updatedAt: now })
      .onConflictDoUpdate({ target: [answers.attemptId, answers.unitKey], set: { value: clean, updatedAt: now } });
  }
  return { ok: true };
}

/** Vaqti o'tgan urinishni deadline vaqti bilan yakunlaydi (cron uchun). */
export async function expireAttempt(db: Db, a: { id: number; deadlineAt: Date }) {
  await finalize(db, a.id, "expired", a.deadlineAt);
}

async function finalize(db: Db, attemptId: number, status: "submitted" | "expired", at: Date) {
  const [a] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  const units = unitsFromRows(await loadExamRows(db, a.examId));
  const saved = await db.select().from(answers).where(eq(answers.attemptId, attemptId));
  const map: AnswerMap = Object.fromEntries(saved.map((s) => [s.unitKey, s.value]));
  const grade = gradeUnits(units, map);
  let finalizedNow = false;

  await db.transaction(async (tx) => {
    for (const r of grade.units) {
      if (r.given === null) continue;
      await tx
        .update(answers)
        .set({ isCorrect: r.correct, pointsAwarded: r.awarded.toFixed(2) })
        .where(and(eq(answers.attemptId, attemptId), eq(answers.unitKey, r.key)));
    }
    const done = await tx
      .update(attempts)
      .set({
        status,
        submittedAt: at,
        rawScore: grade.raw.toFixed(2),
        scaledScore: grade.scaled.toFixed(1),
        level: grade.level,
      })
      .where(and(eq(attempts.id, attemptId), eq(attempts.status, "in_progress")))
      .returning({ id: attempts.id });
    finalizedNow = done.length > 0;
  });
  // xato savollar xatolar daftariga (faqat shu chaqiruv yakunlagan bo'lsa — takrorlanmasin)
  if (finalizedNow) {
    await addAttemptMistakes(db, attemptId, at);
    const [a] = await db.select({ u: attempts.userId }).from(attempts).where(eq(attempts.id, attemptId));
    if (a) {
      await track(db, a.u, "exam_finished", at);
      const correct = grade.units.filter((r) => r.correct).length;
      await award(db, a.u, "exam", String(attemptId), TILLA.exam, at);
      await award(db, a.u, "exam_units", String(attemptId), correct * TILLA.examUnit, at);
      await examDiamonds(db, a.u, attemptId, grade.scaled, grade.level, at);
    }
  }
}

/** 💎 Olmos: yuqori daraja (har variant va daraja uchun bir marta) va oldingi urinishdan +5 ball. */
async function examDiamonds(db: Db, userId: number, attemptId: number, scaled: number, level: string, at: Date) {
  try {
    const [cur] = await db.select({ examId: attempts.examId }).from(attempts).where(eq(attempts.id, attemptId));
    if (!cur) return;
    const d = levelDiamonds(level);
    if (d) await award(db, userId, "level", `${cur.examId}:${level}`, d, at);
    const [prev] = await db.select({ s: attempts.scaledScore }).from(attempts)
      .where(and(eq(attempts.userId, userId), eq(attempts.examId, cur.examId), ne(attempts.id, attemptId), ne(attempts.status, "in_progress"), lt(attempts.submittedAt, at)))
      .orderBy(desc(attempts.submittedAt)).limit(1);
    if (prev?.s != null && scaled - Number(prev.s) >= TILLA.improveMin) await award(db, userId, "improve", String(attemptId), TILLA.improve, at);
  } catch (e) {
    console.error("OLMOS XATOSI:", e);
  }
}

export async function submitAttempt(db: Db, userId: number, attemptId: number, now = new Date()) {
  const a = await loadAttempt(db, attemptId, userId);
  if (a.status === "in_progress") {
    const late = now.getTime() > a.deadlineAt.getTime() + GRACE_SEC * 1000;
    await finalize(db, a.id, late ? "expired" : "submitted", late ? a.deadlineAt : now);
  }
  return getResult(db, userId, attemptId);
}

/** Natija: faqat yakunlangan urinish uchun, to'g'ri javoblar bilan. */
export async function getResult(db: Db, userId: number, attemptId: number, now = new Date()) {
  let a = await loadAttempt(db, attemptId, userId);
  if (await expireIfNeeded(db, a, now)) a = await loadAttempt(db, attemptId, userId);
  if (a.status === "in_progress") throw new ApiError(409, "Imtihon hali yakunlanmagan");

  const rows = await loadExamRows(db, a.examId);
  const [exam] = await db.select({ variantId: exams.variantId }).from(exams).where(eq(exams.id, a.examId));
  const units = unitsFromRows(rows);
  const index = unitIndex(rows);
  const saved = await db.select().from(answers).where(eq(answers.attemptId, a.id));
  const byKey = new Map(saved.map((s) => [s.unitKey, s]));
  const unitDtos = units.map((u) => {
    const s = byKey.get(u.key);
    const meta = index.get(u.key);
    return {
      key: u.key,
      no: u.no,
      label: meta?.label ?? String(u.no),
      topic: meta?.topic ?? null,
      points: u.points,
      given: s?.value ?? null,
      correct: s?.isCorrect ?? false,
      awarded: Number(s?.pointsAwarded ?? 0),
      expected: u.kind === "choice" ? u.correct : u.part.accepted[0],
    };
  });
  return {
    attemptId: a.id,
    variantId: exam.variantId,
    variantName: (await variantNames(db))(exam.variantId),
    status: a.status,
    rawScore: Number(a.rawScore),
    maxRaw: Math.round(units.reduce((s, u) => s + u.points, 0) * 100) / 100,
    scaledScore: Number(a.scaledScore),
    level: a.level,
    disclaimer: "Taxminiy natija: rasmiy Rasch hisobi emas.",
    submittedAt: a.submittedAt,
    units: unitDtos,
    topics: topicSummary(unitDtos),
    compare: await compareWithPrevious(db, a, Number(a.scaledScore), unitDtos),
    // xatolarni ko'rib chiqish uchun savol matnlari (payload: kalitsiz); izoh faqat tekshirilgan savollarda
    questions: rows.map((r) => ({ position: r.position, label: r.label, type: r.type, payload: r.payload, explanation: r.verified ? r.explanation : null })),
  };
}

/** Mavzular bo'yicha: to'plangan / maksimal ball va to'g'ri birliklar soni. */
export function topicSummary(units: Array<{ topic: string | null; points: number; awarded: number; correct: boolean }>) {
  const acc = new Map<string, { id: string; label: string; score: number; max: number; correct: number; total: number }>();
  for (const u of units) {
    const id = u.topic ?? "other";
    const t = acc.get(id) ?? { id, label: topicLabel(u.topic), score: 0, max: 0, correct: 0, total: 0 };
    t.score += u.awarded;
    t.max += u.points;
    t.total += 1;
    if (u.correct) t.correct += 1;
    acc.set(id, t);
  }
  const order = (id: string) => { const i = (TOPIC_IDS as readonly string[]).indexOf(id); return i < 0 ? 99 : i; };
  return [...acc.values()]
    .sort((a, b) => order(a.id) - order(b.id))
    .map((t) => ({ ...t, score: Math.round(t.score * 100) / 100, max: Math.round(t.max * 100) / 100, percent: t.max ? Math.round((t.score / t.max) * 100) : 0 }));
}

type UnitResult = { key: string; label: string; topic: string | null; points: number; awarded: number; correct: boolean };

/**
 * Qayta topshirish: shu variant bo'yicha shu o'quvchining oldingi yakunlangan urinishi bilan solishtirish.
 * Kalit tuzatilganda regradeExam ikkala urinishni ham qayta baholaydi, shuning uchun solishtirish mos. Kalit chiqmaydi — faqat birlik kalitlari.
 */
export async function compareWithPrevious(db: Db, a: { id: number; userId: number; examId: number }, score: number, current: UnitResult[]) {
  const [prev] = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.userId, a.userId), eq(attempts.examId, a.examId), ne(attempts.status, "in_progress"), lt(attempts.id, a.id)))
    .orderBy(desc(attempts.id))
    .limit(1);
  if (!prev) return null;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(attempts)
    .where(and(eq(attempts.userId, a.userId), eq(attempts.examId, a.examId), ne(attempts.status, "in_progress"), lt(attempts.id, a.id)));
  const saved = await db.select().from(answers).where(eq(answers.attemptId, prev.id));
  const before = new Map(saved.map((s) => [s.unitKey, { correct: s.isCorrect ?? false, awarded: Number(s.pointsAwarded ?? 0) }]));
  const fixed: string[] = [];
  const lost: string[] = [];
  for (const u of current) {
    const was = before.get(u.key)?.correct ?? false;
    if (!was && u.correct) fixed.push(u.key);
    if (was && !u.correct) lost.push(u.key);
  }
  const prevTopics = new Map(topicSummary(current.map((u) => ({ ...u, awarded: before.get(u.key)?.awarded ?? 0, correct: before.get(u.key)?.correct ?? false }))).map((t) => [t.id, t]));
  const topics = topicSummary(current)
    .map((t) => ({ id: t.id, label: t.label, before: prevTopics.get(t.id)?.percent ?? 0, after: t.percent }))
    .filter((t) => t.before !== t.after)
    .sort((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before));
  const prevScore = Number(prev.scaledScore ?? 0);
  return {
    attemptNo: n + 1,
    prevAttemptId: prev.id,
    prevSubmittedAt: prev.submittedAt,
    prevScore,
    prevLevel: prev.level,
    delta: Math.round((score - prevScore) * 10) / 10,
    fixed,
    lost,
    topics,
  };
}
