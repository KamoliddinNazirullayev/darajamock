import { and, desc, eq, sql } from "drizzle-orm";
import { savedQuestions } from "@/db/schema";
import { topicLabel } from "@/lib/topics";
import { ApiError, type Db } from "./attempts";
import { activeVariants } from "./cards";
import { gradeQuestion, publicQ, questionRow } from "./daily";

/**
 * Saqlanganlar: o'quvchi savolni belgilaydi va keyin qayta yechadi (mashq kabi — ballga ta'sir qilmaydi).
 * Savol kalitsiz beriladi; tekshiruvdan keyingina to'g'ri javob ko'rinadi.
 * O'quvchi hozir yechayotgan variant savollari imtihon tugaguncha yashirin (tekshiruv ham yopiq).
 */
export const MAX_SAVED = 300;

const valid = (variantId: unknown, label: unknown): variantId is string =>
  typeof variantId === "string" && typeof label === "string" && variantId.length <= 20 && label.length <= 20;

/** Saqlangan savollar kalitlari ("v07:12") — tugma holatini ko'rsatish uchun. */
export async function savedKeys(db: Db, userId: number) {
  const rows = await db.select({ v: savedQuestions.variantId, l: savedQuestions.label }).from(savedQuestions).where(eq(savedQuestions.userId, userId));
  return rows.map((r) => `${r.v}:${r.l}`);
}

export async function saveQuestion(db: Db, userId: number, variantId: unknown, label: unknown, now = new Date()) {
  if (!valid(variantId, label)) throw new ApiError(400, "variantId va label kerak");
  const r = await questionRow(db, variantId, label as string);
  if (!r) throw new ApiError(404, "Savol topilmadi");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(savedQuestions).where(eq(savedQuestions.userId, userId));
  if (n >= MAX_SAVED) throw new ApiError(400, `Ko'pi bilan ${MAX_SAVED} ta savol saqlash mumkin`);
  await db.insert(savedQuestions)
    .values({ userId, variantId, label: label as string, topic: ((r.payload as any)?.topic as string | null) ?? null, createdAt: now })
    .onConflictDoNothing();
  return { saved: true };
}

export async function unsaveQuestion(db: Db, userId: number, variantId: unknown, label: unknown) {
  if (!valid(variantId, label)) throw new ApiError(400, "variantId va label kerak");
  await db.delete(savedQuestions).where(and(eq(savedQuestions.userId, userId), eq(savedQuestions.variantId, variantId), eq(savedQuestions.label, label as string)));
  return { saved: false };
}

/** Ro'yxat (yangisi tepada) savollar bilan — kalitsiz. */
export async function savedList(db: Db, userId: number, now = new Date()) {
  const [rows, active] = await Promise.all([
    db.select().from(savedQuestions).where(eq(savedQuestions.userId, userId)).orderBy(desc(savedQuestions.createdAt), desc(savedQuestions.id)),
    activeVariants(db, userId, now),
  ]);
  const items = [];
  let hidden = 0;
  for (const s of rows) {
    if (active.has(s.variantId)) { hidden++; continue; }
    const r = await questionRow(db, s.variantId, s.label);
    if (!r) continue; // savol o'chirilgan
    items.push({ ...publicQ(s.variantId, r), topicLabel: topicLabel(s.topic), savedAt: s.createdAt });
  }
  return { items, hidden, total: rows.length };
}

export async function savedCheck(db: Db, userId: number, variantId: unknown, label: unknown, given: unknown, now = new Date()) {
  if (!valid(variantId, label) || !given || typeof given !== "object") throw new ApiError(400, "variantId, label va answers kerak");
  const [item] = await db.select().from(savedQuestions)
    .where(and(eq(savedQuestions.userId, userId), eq(savedQuestions.variantId, variantId), eq(savedQuestions.label, label as string)));
  if (!item) throw new ApiError(404, "Savol saqlanmagan");
  if ((await activeVariants(db, userId, now)).has(variantId)) throw new ApiError(403, "Imtihon tugaguncha bu variant savollari yopiq");
  const r = await questionRow(db, variantId, label as string);
  if (!r) throw new ApiError(404, "Savol topilmadi");
  const g = gradeQuestion(r, given as Record<string, unknown>);
  if (!g.units.some((u) => u.given)) throw new ApiError(400, "Avval javob bering");
  return g;
}
