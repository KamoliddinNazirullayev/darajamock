import { tashkentDay } from "./daily";
import { isLang } from "@/lib/i18n";
import { and, asc, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { attempts, exams, invites, users } from "@/db/schema";
import { ApiError, type Db } from "./attempts";
import { displayName, validateProfile } from "@/lib/profile";
import { findDistrict } from "@/lib/districts";
import { track } from "./monitor";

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
      fullName: users.fullName,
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
    name: r.userId === userId ? "Siz" : r.show && (r.fullName || r.firstName) ? (r.fullName || r.firstName)! : "Ishtirokchi",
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

/** Klientga ko'rinadigan profil (telegram id ham — foydalanuvchining o'zi uchun). */
export async function profile(db: Db, userId: number) {
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u) throw new ApiError(404, "Foydalanuvchi topilmadi");
  return {
    telegramId: u.telegramId,
    username: u.username,
    firstName: u.firstName,
    lastName: u.lastName,
    photoUrl: u.photoUrl,
    fullName: u.fullName,
    displayName: displayName(u),
    region: u.region,
    district: u.district,
    school: u.school,
    grade: u.grade,
    targetLevel: u.targetLevel,
    examDate: u.examDate,
    registered: !!u.registeredAt,
    registeredAt: u.registeredAt,
    memberSince: u.createdAt,
    group: u.inviteCode,
    showInRating: u.showInRating,
    language: u.language,
  };
}

export async function overview(db: Db, userId: number) {
  const p = await profile(db, userId);
  return { showInRating: p.showInRating, profile: p, history: await history(db, userId), rating: await rating(db, userId) };
}

/** Anketani saqlaydi (birinchi marta — ro'yxatdan o'tish, keyin — tahrirlash). */
export async function saveProfile(db: Db, userId: number, raw: unknown, now = new Date()) {
  const v = validateProfile(raw, tashkentDay(now));
  if (!v.ok) throw Object.assign(new ApiError(400, Object.values(v.errors)[0]), { fields: v.errors });
  const [cur] = await db.select({ at: users.registeredAt, district: users.district }).from(users).where(eq(users.id, userId));
  // viloyat o'zgarsa, eski tuman endi mos emas — tozalanadi
  const district = v.value.district !== undefined ? v.value.district : findDistrict(v.value.region, cur?.district) ? cur!.district : null;
  await db
    .update(users)
    .set({ ...v.value, district, registeredAt: cur?.at ?? now })
    .where(eq(users.id, userId));
  if (!cur?.at) await track(db, userId, "profile_done", now);
  return profile(db, userId);
}

/** Ilova tili (bot xabarlari ham shu tilda). */
export async function setLanguage(db: Db, userId: number, value: unknown) {
  if (!isLang(value)) throw new ApiError(400, "Til noto'g'ri");
  await db.update(users).set({ language: value }).where(eq(users.id, userId));
  return { language: value };
}

/** Faqat tumanni o'zgartirish (reyting sahifasidan): joriy viloyatga mos bo'lishi kerak. */
export async function setDistrict(db: Db, userId: number, value: unknown) {
  const [u] = await db.select({ region: users.region }).from(users).where(eq(users.id, userId));
  const district = typeof value === "string" && value ? value : null;
  if (district && !findDistrict(u?.region, district)) throw new ApiError(400, "Tumanni tanlang");
  await db.update(users).set({ district }).where(eq(users.id, userId));
  return { district };
}

export async function setShowInRating(db: Db, userId: number, value: unknown) {
  if (typeof value !== "boolean") throw new ApiError(400, "showInRating true/false bo'lishi kerak");
  await db.update(users).set({ showInRating: value }).where(eq(users.id, userId));
  return { showInRating: value };
}
