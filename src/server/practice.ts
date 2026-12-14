import { and, eq, inArray, ne } from "drizzle-orm";
import { exams, practiceLog, questions } from "@/db/schema";
import { questionIndex } from "./qindex";
import { gradeUnits } from "@/lib/scoring";
import { TOPIC_IDS, topicLabel } from "@/lib/topics";
import { ApiError, loadExamRows, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";
import { activeVariants, assertNotActive } from "./guard";

/** Kim so'rayapti: berilsa, u hozir yechayotgan variant yopiladi (routelar doim beradi). */
type Who = { userId: number; now?: Date };

/**
 * Mashq rejimi: vaqtsiz, mavzu bo'yicha. Javoblar saqlanmaydi va ballga kirmaydi.
 * Savollar kalitsiz beriladi; to'g'ri javob faqat foydalanuvchi o'z javobini yuborgandan keyin
 * (natija sahifasidagi kabi, asosiy variant) ko'rsatiladi.
 */
async function examRows(db: Db, variantId: string) {
  const [exam] = await db.select().from(exams).where(eq(exams.variantId, variantId));
  if (!exam || exam.status === "draft") throw new ApiError(404, "Imtihon topilmadi");
  return loadExamRows(db, exam.id);
}

const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

/**
 * Mavzular ro'yxati va tanlangan mavzu savollari. variantId berilmasa — barcha variantlardan
 * (har bir savolda variantId bor: tekshiruvda kerak).
 */
export const PRACTICE_COUNTS = [10, 20, 30] as const;

/** Mavzu parametri: "a" yoki "a,b,c" (aralash). "all" — barcha mavzular. */
export const parseTopics = (t: string | null | undefined) => (t ? t.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20) : []);

export async function practiceSet(db: Db, variantId: string | null, topic: string | null, who?: Who, count?: number | null, rand = Math.random) {
  const active = who ? await activeVariants(db, who.userId, who.now) : new Set<string>();
  if (variantId && active.has(variantId)) await assertNotActive(db, who!.userId, variantId, who!.now);
  const list = (await db.select().from(exams).where(ne(exams.status, "draft")))
    .filter((e) => (!variantId || e.variantId === variantId) && !active.has(e.variantId))
    .sort((a, b) => num(a.variantId) - num(b.variantId));
  if (variantId && !list.length) throw new ApiError(404, "Imtihon topilmadi");
  // yengil ro'yxat (matn/kalitsiz); to'liq qatorlar faqat tanlanganlari uchun
  const examOrder = new Map(list.map((e, i) => [e.id, i]));
  const all = (await questionIndex(db))
    .filter((q) => examOrder.has(q.examId))
    .sort((a, b) => examOrder.get(a.examId)! - examOrder.get(b.examId)! || a.position - b.position);

  const topicOf = (r: { topic: string | null }) => r.topic ?? "other";
  const counts = new Map<string, number>();
  for (const row of all) counts.set(topicOf(row), (counts.get(topicOf(row)) ?? 0) + 1);
  const order = (id: string) => { const i = (TOPIC_IDS as readonly string[]).indexOf(id); return i < 0 ? 99 : i; };
  const topics = [...counts.entries()]
    .map(([id, count]) => ({ id, label: topicLabel(id), count }))
    .sort((a, b) => order(a.id) - order(b.id));
  const want = parseTopics(topic);
  let picked = !want.length ? [] : want.includes("all") ? all : all.filter((row) => want.includes(topicOf(row)));
  if (count && picked.length > count) {
    // N ta savol: avval hali mashq qilinmaganlar, tasodifiy tartibda
    const seen = who ? new Set((await db.select({ v: practiceLog.variantId, l: practiceLog.label }).from(practiceLog)
      .where(and(eq(practiceLog.userId, who.userId)))).map((r) => `${r.v}:${r.l}`)) : new Set<string>();
    const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const isSeen = (x: (typeof picked)[number]) => seen.has(`${x.variantId}:${x.label}`);
    picked = [...shuffle(picked.filter((x) => !isSeen(x))), ...shuffle(picked.filter(isSeen))].slice(0, count);
  }
  return {
    variantId,
    hidden: active.size,
    topics,
    questions: await fullRows(db, picked),
  };
}

/** Tanlangan savollarning kalitsiz payload'i — faqat shular bazadan to'liq olinadi. */
async function fullRows(db: Db, picked: Array<{ id: number; variantId: string }>) {
  if (!picked.length) return [];
  const rows = await db
    .select({ id: questions.id, position: questions.position, label: questions.label, type: questions.type, payload: questions.payload })
    .from(questions)
    .where(inArray(questions.id, picked.map((p) => p.id)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return picked.flatMap(({ id, variantId }) => {
    const r = byId.get(id);
    return r ? [{ variantId, position: r.position, label: r.label, type: r.type, payload: r.payload }] : [];
  });
}

/** Bitta topshiriq javoblarini tekshiradi: { "36a": "...", "36b": "..." } yoki { "12": "B" }. */
export async function checkPractice(db: Db, variantId: string, label: unknown, given: unknown, who?: Who) {
  if (typeof label !== "string" || !given || typeof given !== "object") throw new ApiError(400, "label va answers kerak");
  if (who) await assertNotActive(db, who.userId, variantId, who.now);
  const rows = await examRows(db, variantId);
  const index = unitIndex(rows);
  const units = unitsFromRows(rows).filter((u) => index.get(u.key)?.label === label);
  const row = rows.find((r) => r.label === label);
  if (!units.length) throw new ApiError(400, "Topshiriq topilmadi");
  const map: Record<string, string> = {};
  for (const u of units) {
    const v = (given as Record<string, unknown>)[u.key];
    if (typeof v === "string" && v.trim()) map[u.key] = v.slice(0, 200);
  }
  if (!Object.keys(map).length) throw new ApiError(400, "Avval javob bering");
  const graded = gradeUnits(units, map);
  return {
    label,
    topic: ((row?.payload as any)?.topic as string | null) ?? null,
    explanation: row?.verified ? row.explanation : null,
    units: graded.units.map((r, i) => {
      const u = units[i];
      return { key: r.key, given: r.given, correct: r.correct, expected: u.kind === "choice" ? u.correct : u.part.accepted[0] };
    }),
  };
}
