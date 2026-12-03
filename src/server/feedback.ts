import { and, desc, eq, gte, sql } from "drizzle-orm";
import { attempts, examFeedback, exams, users } from "@/db/schema";
import { ApiError, type Db } from "./attempts";
import { variantNames } from "./variants";

import { FEEDBACK_TAGS, type FeedbackDto, type FeedbackTag } from "@/lib/feedback";

/** Imtihondan keyingi fikr: 1–5 baho, tayyor belgilar va ixtiyoriy izoh. Har bir urinishga bitta. */
export { FEEDBACK_TAGS };

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

async function ownFinished(db: Db, userId: number, attemptId: number) {
  const [a] = await db.select({ status: attempts.status, variantId: exams.variantId })
    .from(attempts).innerJoin(exams, eq(exams.id, attempts.examId))
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, userId)));
  if (!a) throw new ApiError(404, "Urinish topilmadi");
  if (a.status === "in_progress") throw new ApiError(400, "Imtihon hali tugamagan");
  return a;
}

export async function getFeedback(db: Db, userId: number, attemptId: number): Promise<FeedbackDto | null> {
  await ownFinished(db, userId, attemptId);
  const [f] = await db.select().from(examFeedback).where(eq(examFeedback.attemptId, attemptId));
  return f ? { rating: f.rating, tags: f.tags as FeedbackTag[], comment: f.comment } : null;
}

/**
 * Saqlaydi (qayta yuborilsa — yangilaydi). `alert` — adminlarga yuboriladigan matn:
 * faqat birinchi marta va baho ≤ 2 yoki izoh bo'lsa.
 */
export async function saveFeedback(db: Db, userId: number, attemptId: number, raw: unknown, now = new Date()) {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rating = Number(r.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, "Bahoni tanlang (1–5)");
  const tags = [...new Set(Array.isArray(r.tags) ? r.tags.filter((t): t is FeedbackTag => typeof t === "string" && t in FEEDBACK_TAGS) : [])];
  const comment = typeof r.comment === "string" ? r.comment.trim().slice(0, 1000) || null : null;
  const a = await ownFinished(db, userId, attemptId);

  const [prev] = await db.select({ id: examFeedback.id }).from(examFeedback).where(eq(examFeedback.attemptId, attemptId));
  await db.insert(examFeedback).values({ attemptId, userId, rating, tags, comment, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: examFeedback.attemptId, set: { rating, tags, comment, updatedAt: now } });

  let alert: string | null = null;
  if (!prev && (rating <= 2 || comment)) {
    const [u] = await db.select({ name: sql<string>`coalesce(${users.fullName}, ${users.username}, ${users.firstName}, ${users.telegramId}::text)` })
      .from(users).where(eq(users.id, userId));
    const vn = await variantNames(db);
    alert = [
      `💬 Imtihon fikri: ${stars(rating)} · ${vn(a.variantId)} (${a.variantId}) · ${u?.name ?? "—"}`,
      tags.length ? tags.map((t) => FEEDBACK_TAGS[t]).join(", ") : null,
      comment ? `«${comment}»` : null,
      "Hammasi: /feedback",
    ].filter(Boolean).join("\n");
  }
  return { feedback: { rating, tags, comment } satisfies FeedbackDto, alert };
}

/** Admin /feedback: oxirgi N kun — o'rtacha baho, taqsimot, belgilar, variantlar, oxirgi izohlar. */
export async function feedbackSummary(db: Db, days = 30, now = new Date()) {
  const since = new Date(now.getTime() - days * 86400_000);
  const rows = await db.select({
    rating: examFeedback.rating, tags: examFeedback.tags, comment: examFeedback.comment, at: examFeedback.updatedAt, variantId: exams.variantId,
    name: sql<string>`coalesce(${users.fullName}, ${users.username}, ${users.firstName}, ${users.telegramId}::text)`,
  })
    .from(examFeedback)
    .innerJoin(attempts, eq(attempts.id, examFeedback.attemptId))
    .innerJoin(exams, eq(exams.id, attempts.examId))
    .innerJoin(users, eq(users.id, examFeedback.userId))
    .where(gte(examFeedback.updatedAt, since))
    .orderBy(desc(examFeedback.updatedAt));
  if (!rows.length) return { count: 0, avg: null, text: `Oxirgi ${days} kunda imtihon fikri yo'q.` };

  const avg = Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10;
  const dist = [5, 4, 3, 2, 1].map((n) => `${n}★ ${rows.filter((r) => r.rating === n).length}`).join(" · ");
  const tagCount = new Map<FeedbackTag, number>();
  for (const r of rows) for (const t of r.tags as FeedbackTag[]) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
  const tagLines = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => `• ${FEEDBACK_TAGS[t]} — ${n}`);
  const vn = await variantNames(db);
  const byVar = new Map<string, number[]>();
  for (const r of rows) byVar.set(r.variantId, [...(byVar.get(r.variantId) ?? []), r.rating]);
  const varLines = [...byVar.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([v, rs]) => `• ${vn(v)} (${v}): ${Math.round((rs.reduce((s, x) => s + x, 0) / rs.length) * 10) / 10}★ · ${rs.length} ta`);
  const comments = rows.filter((r) => r.comment).slice(0, 5)
    .map((r) => `• ${stars(r.rating)} ${vn(r.variantId)} · ${r.name}: «${r.comment}»`);

  const text = [
    `Imtihon fikrlari · oxirgi ${days} kun`,
    `${rows.length} ta · o'rtacha ${avg}★`,
    dist,
    tagLines.length ? `\nBelgilar:\n${tagLines.join("\n")}` : null,
    `\nVariantlar:\n${varLines.join("\n")}`,
    comments.length ? `\nOxirgi izohlar:\n${comments.join("\n")}` : null,
  ].filter(Boolean).join("\n");
  return { count: rows.length, avg, text };
}
