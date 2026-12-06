import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { blits, exams, questions } from "@/db/schema";
import { logPractice } from "./teacher";
import { levelFor, round1, SCALE_MAX } from "@/lib/scoring";
import { topicLabel } from "@/lib/topics";
import { ApiError, GRACE_SEC, type Db } from "./attempts";
import { activeVariants } from "./guard";
import { addMistake, CLOSED, gradeQuestion, maskActive, publicQ, questionRow, tashkentDay } from "./daily";
import { track } from "./monitor";
import { TILLA, award } from "./tilla";

/**
 * Blits — qisqa diagnostika: 10 ta yopiq savol, imkon qadar har mavzudan bittadan, 8 daqiqa (deadline serverda).
 * Natija: to'g'ri javoblar, TAXMINIY daraja (10 savol — juda taxminiy), zaif mavzular. Xatolar daftarga tushadi.
 * Kalit faqat yakunlangandan keyin; hozir yechilayotgan variant savollarida yashirin (qoida 1).
 */
export const BLITS_SIZE = 10;
export const BLITS_MINUTES = 8;
/** Vaqtli mashq: har savolga 1,5 daqiqa (kunlik test bilan bir xil sur'at). */
export const PRACTICE_SEC_PER_Q = 90;

type Item = { variantId: string; label: string; topic: string | null };
export type SessionOpts = { kind: "blits" } | { kind: "practice"; topics: string[]; count: number };
const BLITS: SessionOpts = { kind: "blits" };

/** Savollar: mavzular aralash tartibda, har biridan bittadan; oldingi blitslarda bo'lganlari imkon qadar takrorlanmaydi. */
export async function pickBlitsItems(db: Db, userId: number, rand = Math.random, now = new Date(), opts: SessionOpts = BLITS): Promise<Item[]> {
  const active = await activeVariants(db, userId, now);
  const prev = await db.select({ items: blits.items }).from(blits).where(and(eq(blits.userId, userId), eq(blits.kind, opts.kind)));
  const seen = new Set(prev.flatMap((p) => (p.items as Item[]).map((i) => `${i.variantId}:${i.label}`)));
  const pool = (await db.select({ v: exams.variantId, q: questions }).from(questions).innerJoin(exams, eq(exams.id, questions.examId)).where(ne(exams.status, "draft")))
    .filter((x) => CLOSED.has(x.q.type) && !active.has(x.v))
    .map((x) => ({ variantId: x.v, label: x.q.label, topic: ((x.q.payload as any).topic as string | undefined) ?? null }));
  const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (opts.kind === "practice") {
    const want = opts.topics.includes("all") || !opts.topics.length ? pool : pool.filter((p) => p.topic && opts.topics.includes(p.topic));
    const isSeen = (p: Item) => seen.has(`${p.variantId}:${p.label}`);
    return [...shuffle(want.filter((p) => !isSeen(p))), ...shuffle(want.filter(isSeen))].slice(0, opts.count);
  }
  const fresh = pool.filter((p) => !seen.has(`${p.variantId}:${p.label}`));
  const src = fresh.length >= BLITS_SIZE ? fresh : pool;
  const byTopic = new Map<string, Item[]>();
  for (const p of shuffle([...src])) byTopic.set(p.topic ?? "", [...(byTopic.get(p.topic ?? "") ?? []), p]);
  const chosen: Item[] = [];
  // aylanma: har mavzudan bittadan, keyin yana
  const topics = shuffle([...byTopic.keys()]);
  while (chosen.length < BLITS_SIZE && topics.some((t) => byTopic.get(t)!.length)) {
    for (const t of topics) {
      const x = byTopic.get(t)!.shift();
      if (x && chosen.length < BLITS_SIZE) chosen.push(x);
    }
  }
  return chosen;
}

async function blitsState(db: Db, b: typeof blits.$inferSelect, now: Date) {
  const items = b.items as Item[];
  const qs = [];
  for (const [i, it] of items.entries()) {
    const r = await questionRow(db, it.variantId, it.label);
    if (r) qs.push({ index: i, ...publicQ(it.variantId, r) });
  }
  return {
    id: b.id,
    kind: b.kind,
    status: b.submittedAt ? "submitted" : "in_progress",
    secondsLeft: Math.max(0, Math.floor((b.deadlineAt.getTime() - now.getTime()) / 1000)),
    questions: qs,
    answers: b.answers as Record<string, string>,
  };
}

const expired = (b: typeof blits.$inferSelect, now: Date) => now.getTime() > b.deadlineAt.getTime() + GRACE_SEC * 1000;

async function own(db: Db, userId: number, id: unknown) {
  const n = Number(id);
  if (!Number.isInteger(n)) throw new ApiError(400, "Noto'g'ri so'rov");
  const [b] = await db.select().from(blits).where(and(eq(blits.id, n), eq(blits.userId, userId)));
  if (!b) throw new ApiError(404, "Diagnostika topilmadi");
  return b;
}

/** Boshlash yoki davom ettirish (shu turdagi ochiq seans bo'lsa — o'sha). Vaqti o'tgan tugallanmagani avval yakunlanadi. */
export async function startBlits(db: Db, userId: number, now = new Date(), rand = Math.random, opts: SessionOpts = BLITS) {
  const [open] = await db.select().from(blits).where(and(eq(blits.userId, userId), eq(blits.kind, opts.kind), isNull(blits.submittedAt))).orderBy(desc(blits.startedAt)).limit(1);
  if (open && !expired(open, now)) return blitsState(db, open, now);
  if (open) await finalize(db, userId, open, now);
  const items = await pickBlitsItems(db, userId, rand, now, opts);
  if (!items.length) throw new ApiError(404, "Savollar topilmadi");
  const sec = opts.kind === "practice" ? items.length * PRACTICE_SEC_PER_Q : BLITS_MINUTES * 60;
  const [b] = await db.insert(blits)
    .values({ userId, kind: opts.kind, items, startedAt: now, deadlineAt: new Date(now.getTime() + sec * 1000), total: items.length })
    .returning();
  return blitsState(db, b, now);
}

/** Vaqtli mashq: mavzular ("all" — hammasi) va savollar soni (10/20/30). Faqat test (yopiq) savollari. */
export async function startTimedPractice(db: Db, userId: number, topics: unknown, count: unknown, now = new Date(), rand = Math.random) {
  const list = (Array.isArray(topics) ? topics : []).filter((t): t is string => typeof t === "string").slice(0, 20);
  const n = Number(count);
  if (![10, 20, 30].includes(n)) throw new ApiError(400, "Savollar soni 10, 20 yoki 30 bo'lishi kerak");
  return startBlits(db, userId, now, rand, { kind: "practice", topics: list.length ? list : ["all"], count: n });
}

export async function saveBlitsAnswer(db: Db, userId: number, id: unknown, index: unknown, value: unknown, now = new Date()) {
  const b = await own(db, userId, id);
  if (b.submittedAt) throw new ApiError(409, "Diagnostika yakunlangan");
  if (expired(b, now)) throw new ApiError(409, "Vaqt tugadi");
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= (b.items as unknown[]).length) throw new ApiError(400, "Noto'g'ri savol");
  const v = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (v && !["A", "B", "C", "D"].includes(v)) throw new ApiError(400, "Noto'g'ri variant");
  const next = { ...(b.answers as Record<string, string>) };
  if (v) next[String(i)] = v; else delete next[String(i)];
  await db.update(blits).set({ answers: next }).where(eq(blits.id, b.id));
  return { ok: true };
}

async function grade(db: Db, b: typeof blits.$inferSelect) {
  const items = b.items as Item[];
  const given = b.answers as Record<string, string>;
  const out = [];
  let correct = 0;
  for (const [i, it] of items.entries()) {
    const r = await questionRow(db, it.variantId, it.label);
    if (!r) continue;
    const g = gradeQuestion(r, given[String(i)] ? { [r.label]: given[String(i)] } : {});
    if (g.allCorrect) correct++;
    out.push({ index: i, variantId: it.variantId, label: it.label, topic: ((r.payload as any).topic as string | undefined) ?? it.topic, correct: g.allCorrect, given: given[String(i)] ?? null, expected: g.units[0]?.expected ?? null, explanation: g.explanation });
  }
  return { correct, total: items.length, items: out };
}

/** Xulosa: taxminiy ball/daraja va mavzular (zaifi oldinda). */
function summary(g: Awaited<ReturnType<typeof grade>>) {
  const scaled = round1((g.correct / Math.max(1, g.total)) * SCALE_MAX);
  const by = new Map<string, { correct: number; total: number }>();
  for (const it of g.items) {
    const k = it.topic ?? "other";
    const t = by.get(k) ?? { correct: 0, total: 0 };
    t.total++; if (it.correct) t.correct++;
    by.set(k, t);
  }
  const topics = [...by].map(([id, t]) => ({ id, label: topicLabel(id), ...t })).sort((a, b) => a.correct / a.total - b.correct / b.total);
  return { scaled, level: levelFor(scaled), topics, weak: topics.filter((t) => t.correct < t.total).slice(0, 3) };
}

async function finalize(db: Db, userId: number, b: typeof blits.$inferSelect, now: Date) {
  const g = await grade(db, b);
  if (!b.submittedAt) {
    const at = expired(b, now) ? b.deadlineAt : now;
    const upd = await db.update(blits).set({ submittedAt: at, correct: g.correct })
      .where(and(eq(blits.id, b.id), isNull(blits.submittedAt))).returning({ id: blits.id });
    if (upd.length) {
      for (const it of g.items) if (!it.correct) await addMistake(db, userId, it.variantId, it.label, it.topic, now);
      if (b.kind === "practice") { for (const it of g.items) if (it.given) await logPractice(db, userId, it.variantId, it.label, it.topic, it.correct, now); }
      else {
        await track(db, userId, "blits_done", now);
        await award(db, userId, "blits", tashkentDay(now), TILLA.blits, now);
      }
    }
  }
  return g;
}

/** Yakunlash (qayta chaqirish xavfsiz): natija, taxminiy daraja, zaif mavzular, tahlil. */
export async function submitBlits(db: Db, userId: number, id: unknown, now = new Date()) {
  const b = await own(db, userId, id);
  const g = await finalize(db, userId, b, now);
  return { id: b.id, kind: b.kind, ...summary(g), ...(await maskActive(db, userId, g, now)) };
}

/** Yakunlangan diagnostika natijasi (tahlil bilan). */
export async function blitsResult(db: Db, userId: number, id: unknown, now = new Date()) {
  const b = await own(db, userId, id);
  if (!b.submittedAt) throw new ApiError(409, "Diagnostika hali yakunlanmagan");
  const g = await grade(db, b);
  return { id: b.id, kind: b.kind, ...summary(g), ...(await maskActive(db, userId, g, now)), state: await blitsState(db, b, now) };
}

/** Bosh sahifa uchun: oxirgi natija (kalitsiz) va tugallanmagani bormi. */
export async function blitsOverview(db: Db, userId: number, now = new Date()) {
  const rows = await db.select().from(blits).where(and(eq(blits.userId, userId), eq(blits.kind, "blits"))).orderBy(desc(blits.startedAt)).limit(5);
  const open = rows.find((r) => !r.submittedAt && !expired(r, now));
  const last = rows.find((r) => r.submittedAt);
  let lastOut = null;
  if (last) {
    const s = summary(await grade(db, last));
    lastOut = { id: last.id, correct: last.correct ?? 0, total: last.total, level: s.level, scaled: s.scaled, weak: s.weak.map((w) => ({ id: w.id, label: w.label })), at: last.submittedAt!.toISOString() };
  }
  return { inProgress: !!open, last: lastOut, count: rows.filter((r) => r.submittedAt).length };
}
