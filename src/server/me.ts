import { and, asc, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { attempts, exams, invites, users } from "@/db/schema";
import { ApiError, type Db } from "./attempts";

const finished = ne(attempts.status, "in_progress");

/** Yakunlangan urinishlar (eskidan yangiga): o'sish grafigi va ro'yxat uchun. */
export async function history(db: Db, userId: number) {
  const rows = await db
    .select({
      attemptId: attempts.id,
      variantId: exams.variantId,
      status: attempts.status,
      submittedAt: attempts.submittedAt,
      scaledScore: sql<number>`${attempts.scaledScore}::float`,
      level: attempts.level,
    })
    .from(attempts)
    .innerJoin(exams, eq(exams.id, attempts.examId))
    .where(and(eq(attempts.userId, userId), finished))
    .orderBy(asc(attempts.submittedAt))
    .limit(50);
  return rows;
}

/**
 * Guruh reytingi: foydalanuvchi qaysi taklif kodi bilan kirgan bo'lsa, o'sha guruh ichida eng yaxshi ball bo'yicha.
 * Ism faqat o'zi rozi bo'lsa (show_in_rating) ko'rsatiladi, aks holda "Ishtirokchi".
 */
export async function rating(db: Db, userId: number, limit = 10) {
  const [me] = await db.select().from(users).where(eq(users.id, userId));
  if (!me?.inviteCode) return { group: null, rows: [], me: null, size: 0 };
  const [inv] = await db.select({ note: invites.note }).from(invites).where(eq(invites.code, me.inviteCode));

  const best = await db
    .select({
      userId: users.id,
      firstName: users.firstName,
      show: users.showInRating,
      best: sql<number>`max(${attempts.scaledScore})::float`,
    })
    .from(users)
    .innerJoin(attempts, and(eq(attempts.userId, users.id), finished))
    .where(and(eq(users.inviteCode, me.inviteCode), isNotNull(users.accessGrantedAt)))
    .groupBy(users.id)
    .orderBy(desc(sql`max(${attempts.scaledScore})`), asc(users.id));

  const rows = best.map((r, i) => ({
    place: i + 1,
    name: r.userId === userId ? "Siz" : r.show && r.firstName ? r.firstName : "Ishtirokchi",
    best: r.best,
    isMe: r.userId === userId,
  }));
  return {
    group: inv?.note ?? me.inviteCode,
    rows: rows.slice(0, limit),
    me: rows.find((r) => r.isMe) ?? null,
    size: rows.length,
  };
}

export async function overview(db: Db, userId: number) {
  const [me] = await db.select({ showInRating: users.showInRating }).from(users).where(eq(users.id, userId));
  return { showInRating: me?.showInRating ?? false, history: await history(db, userId), rating: await rating(db, userId) };
}

export async function setShowInRating(db: Db, userId: number, value: unknown) {
  if (typeof value !== "boolean") throw new ApiError(400, "showInRating true/false bo'lishi kerak");
  await db.update(users).set({ showInRating: value }).where(eq(users.id, userId));
  return { showInRating: value };
}
