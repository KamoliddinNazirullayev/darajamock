import { createHash } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { cardProgress, exams, questions } from "@/db/schema";
import { topicLabel } from "@/lib/topics";
import { ApiError, type Db } from "./attempts";
import { tashkentDay } from "./daily";
import { activeVariants } from "./guard";
import { TILLA, awardCapped } from "./tilla";
export { activeVariants };

/**
 * Sana kartochkalari: barcha variantlardagi "voqea → yil" juftliklari (xronologiya bandlari va 33–35 blok variantlari).
 * Manba — baza (paneldagi tahrirlar hisobga olinadi). Yil kalit hisoblanadi: klientga faqat javobdan keyin chiqadi,
 * va o'quvchi hozir yechayotgan variantning kartochkalari imtihon tugaguncha berilmaydi.
 * Takrorlash — Leitner: to'g'ri → keyingi quti, xato → 1-quti (ertaga).
 */
export const INTERVALS = [0, 1, 3, 7, 16, 35]; // quti → necha kundan keyin
export const LEARNED_BOX = 4;
export const SESSION_SIZE = 20;
export const NEW_PER_SESSION = 10;

export type Card = { id: string; text: string; textRu?: string; year: number; topic: string | null; variantIds: string[] };

const addDays = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
const norm = (s: string) => s.toLowerCase().replace(/[‘’ʻʼ'`"“”«»]/g, "").replace(/\s+/g, " ").trim();
export const cardId = (text: string, year: number) => createHash("sha1").update(`${norm(text)}|${year}`).digest("hex").slice(0, 12);

/** Bazadagi savollardan kartochkalar to'plami (takrorlar birlashtiriladi). */
export async function buildDeck(db: Db): Promise<Card[]> {
  const rows = await db
    // faqat kartochka uchun kerakli qismlar (savol matni, variantlar, ruscha stem va h.k. tortilmaydi — trafik)
    .select({
      variantId: exams.variantId, type: questions.type,
      payload: sql<unknown>`jsonb_build_object('topic', ${questions.payload}->'topic', 'items', ${questions.payload}->'items', 'shared_options', ${questions.payload}->'shared_options',
        'ru', jsonb_build_object('items', ${questions.payload}->'ru'->'items', 'shared_options', ${questions.payload}->'ru'->'shared_options'))`,
      answerKey: sql<unknown>`jsonb_build_object('years', ${questions.answerKey}->'years')`,
    })
    .from(questions)
    .innerJoin(exams, eq(questions.examId, exams.id))
    .where(inArray(questions.type, ["chronology", "block_matching"]));
  const deck = new Map<string, Card>();
  const add = (text: unknown, year: unknown, topic: string | null, variantId: string, ru?: unknown) => {
    if (typeof text !== "string" || !text.trim() || typeof year !== "number" || !Number.isFinite(year)) return;
    const id = cardId(text, year);
    const c = deck.get(id);
    const textRu = typeof ru === "string" && ru.trim() ? ru.trim() : undefined;
    if (c) { if (!c.variantIds.includes(variantId)) c.variantIds.push(variantId); c.textRu ??= textRu; return; }
    deck.set(id, { id, text: text.trim(), ...(textRu ? { textRu } : {}), year, topic, variantIds: [variantId] });
  };
  for (const r of rows) {
    const p = r.payload as any;
    const k = r.answerKey as any;
    const topic = p?.topic ?? null;
    if (r.type === "chronology" && Array.isArray(p?.items) && Array.isArray(k?.years)) {
      const ruItems: any[] = Array.isArray(p.ru?.items) ? p.ru.items : [];
      const txt = (it: any) => (typeof it === "string" ? it : it?.text);
      p.items.forEach((it: any, i: number) => add(txt(it), k.years[i], topic, r.variantId, txt(ruItems[i])));
    }
    if (r.type === "block_matching" && p?.shared_options && k?.years) {
      for (const [letter, o] of Object.entries(p.shared_options as Record<string, { text: string }>)) add(o?.text, k.years[letter], topic, r.variantId, p.ru?.shared_options?.[letter]?.text);
    }
  }
  return [...deck.values()].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}

async function loadState(db: Db, userId: number, now: Date) {
  const [deck, active, progress] = await Promise.all([
    buildDeck(db),
    activeVariants(db, userId, now),
    db.select().from(cardProgress).where(eq(cardProgress.userId, userId)),
  ]);
  const visible = deck.filter((c) => !c.variantIds.some((v) => active.has(v)));
  return { deck, visible, hidden: deck.length - visible.length, progress: new Map(progress.map((p) => [p.cardId, p])) };
}

export async function cardsOverview(db: Db, userId: number, now = new Date()) {
  const today = tashkentDay(now);
  const { deck, visible, hidden, progress } = await loadState(db, userId, now);
  let learned = 0, due = 0, fresh = 0;
  for (const c of visible) {
    const p = progress.get(c.id);
    if (!p) fresh++;
    else { if (p.box >= LEARNED_BOX) learned++; if (p.dueDay <= today) due++; }
  }
  const boxes = [1, 2, 3, 4, 5].map((b) => deck.filter((c) => progress.get(c.id)?.box === b).length);
  return { total: deck.length, learned, due, fresh, hidden, boxes };
}

/** Takrorlash seansi: avval vaqti kelganlar, keyin yangilari (≤10). Yil berilmaydi. */
export async function cardsSession(db: Db, userId: number, now = new Date(), random = Math.random) {
  const today = tashkentDay(now);
  const { visible, progress } = await loadState(db, userId, now);
  const due = visible.filter((c) => { const p = progress.get(c.id); return p && p.dueDay <= today; })
    .sort((a, b) => progress.get(a.id)!.dueDay.localeCompare(progress.get(b.id)!.dueDay) || progress.get(a.id)!.box - progress.get(b.id)!.box);
  const fresh = visible.filter((c) => !progress.has(c.id));
  for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
  const picked = [...due.slice(0, SESSION_SIZE)];
  picked.push(...fresh.slice(0, Math.min(NEW_PER_SESSION, SESSION_SIZE - picked.length)));
  return {
    cards: picked.map((c) => ({ id: c.id, text: c.text, textRu: c.textRu ?? null, topic: c.topic, topicLabel: c.topic ? topicLabel(c.topic) : null, variantIds: c.variantIds, box: progress.get(c.id)?.box ?? 0 })),
  };
}

/** "1868", " 1868-yil " → 1868; bo'sh/"bilmayman" → null. */
export function parseYear(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const m = v.match(/\d{3,4}/);
  return m ? Number(m[0]) : null;
}

export async function cardsCheck(db: Db, userId: number, id: unknown, answer: unknown, now = new Date()) {
  if (typeof id !== "string") throw new ApiError(400, "id kerak");
  const { visible, progress } = await loadState(db, userId, now);
  const card = visible.find((c) => c.id === id);
  if (!card) throw new ApiError(404, "Kartochka topilmadi (imtihon davomida shu variant kartochkalari yopiq)");
  const given = parseYear(answer);
  const correct = given === card.year;
  const today = tashkentDay(now);
  const prev = progress.get(id);
  const box = correct ? Math.min(5, (prev?.box ?? 0) + 1) : 1;
  const dueDay = addDays(today, INTERVALS[box]);
  await db
    .insert(cardProgress)
    .values({ userId, cardId: id, box, dueDay, seen: 1, correct: correct ? 1 : 0, lastAt: now })
    .onConflictDoUpdate({
      target: [cardProgress.userId, cardProgress.cardId],
      set: { box, dueDay, seen: (prev?.seen ?? 0) + 1, correct: (prev?.correct ?? 0) + (correct ? 1 : 0), lastAt: now },
    });
  // Tilla: kartochka kuniga bir marta hisoblanadi
  if (correct && (!prev || tashkentDay(prev.lastAt) !== today)) await awardCapped(db, userId, "cards", TILLA.card, TILLA.cardCap, now);
  return { id, correct, given, year: card.year, box, dueDay, diff: given === null ? null : given - card.year };
}
