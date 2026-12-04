import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { exams, questions, reports, users } from "@/db/schema";
import { ApiError, type Db } from "./attempts";
import { sendSafe } from "./notify";
import { variantNames } from "./variants";
import { asLang, tr, type Lang } from "@/lib/i18n";

export const REPORT_REASONS = {
  question: "Savol matnida xato",
  options: "Javob variantlarida xato",
  answer: "To'g'ri javob noto'g'ri ko'rsatilgan",
  image: "Rasm yoki jadval ko'rinmayapti",
  other: "Boshqa",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

/** "Savolda xato bor": saqlaydi. Spamga qarshi: bitta foydalanuvchi bir soatda 20 tadan ko'p yubora olmaydi. */
export async function createReport(
  db: Db,
  userId: number,
  input: { variantId?: unknown; label?: unknown; reason?: unknown; message?: unknown },
  now = new Date(),
) {
  const variantId = typeof input.variantId === "string" ? input.variantId : "v07";
  const label = typeof input.label === "string" ? input.label.trim() : "";
  const reason = typeof input.reason === "string" && input.reason in REPORT_REASONS ? (input.reason as ReportReason) : null;
  const message = typeof input.message === "string" ? input.message.trim().slice(0, 1000) || null : null;
  if (!reason) throw new ApiError(400, "Sababni tanlang");
  if (reason === "other" && !message) throw new ApiError(400, "Xatoni qisqacha yozing");

  const [q] = await db
    .select({ id: questions.id })
    .from(questions)
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(and(eq(exams.variantId, variantId), eq(questions.label, label)));
  if (!q) throw new ApiError(400, "Topshiriq topilmadi");

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(reports)
    .where(and(eq(reports.userId, userId), gt(reports.createdAt, new Date(now.getTime() - 3600_000))));
  if (n >= 20) throw new ApiError(429, "Juda ko'p xabar yuborildi. Birozdan so'ng urinib ko'ring.");

  const [row] = await db.insert(reports).values({ userId, variantId, questionLabel: label, reason, message, createdAt: now }).returning();
  return row;
}

export async function listReports(db: Db, opts: { openOnly?: boolean; limit?: number } = {}) {
  return db
    .select({
      id: reports.id, variantId: reports.variantId, label: reports.questionLabel, reason: reports.reason,
      message: reports.message, resolved: reports.resolved, createdAt: reports.createdAt,
      user: sql<string>`coalesce(${users.fullName}, ${users.username}, ${users.firstName}, ${users.telegramId}::text)`,
    })
    .from(reports)
    .innerJoin(users, eq(users.id, reports.userId))
    .where(opts.openOnly ? eq(reports.resolved, false) : undefined)
    .orderBy(desc(reports.createdAt))
    .limit(opts.limit ?? 15);
}

/** Bot /resolve ID. Yangi yopilgan bo'lsa — o'quvchiga xabar. */
export async function resolveReport(db: Db, id: number, now = new Date()) {
  const [r] = await db.select({ id: reports.id, resolved: reports.resolved }).from(reports).where(eq(reports.id, id));
  if (!r) return false;
  if (!r.resolved) {
    await db.update(reports).set({ resolved: true, resolvedAt: now }).where(and(eq(reports.id, id), eq(reports.resolved, false)));
    await notifyResolved(db, [id]);
  }
  return true;
}

export type ReportStatus = "open" | "fixed" | "reviewed";

/** Holat: hal qilinmagan — "open"; xabardan keyin savol tahrirlangan — "fixed"; aks holda — "reviewed" (xato topilmadi yoki tuzatish kerak emas). */
async function withStatus(db: Db, rows: Array<typeof reports.$inferSelect>) {
  if (!rows.length) return [];
  const qs = await db
    .select({ v: exams.variantId, label: questions.label, editedAt: questions.editedAt })
    .from(questions).innerJoin(exams, eq(exams.id, questions.examId))
    .where(inArray(exams.variantId, [...new Set(rows.map((r) => r.variantId))]));
  const edited = new Map(qs.map((q) => [`${q.v}:${q.label}`, q.editedAt]));
  return rows.map((r) => {
    const e = edited.get(`${r.variantId}:${r.questionLabel}`);
    const status: ReportStatus = !r.resolved ? "open" : e && e > r.createdAt ? "fixed" : "reviewed";
    return { r, status };
  });
}

const STATUS_TEXT: Record<Exclude<ReportStatus, "open">, string> = { fixed: "savol tuzatildi", reviewed: "ko'rib chiqildi, o'zgartirish kerak emas" };

/** Yangi yopilgan xabarlar egalariga bitta xabar (foydalanuvchi bo'yicha). Xato bo'lsa jim. */
export async function notifyResolved(db: Db, ids: number[]) {
  if (!ids.length) return;
  try {
    const rows = await db.select().from(reports).where(inArray(reports.id, ids));
    const list = await withStatus(db, rows);
    const vn = await variantNames(db);
    const byUser = new Map<number, Array<(lang: Lang) => string>>();
    for (const { r, status } of list) {
      if (status === "open") continue;
      const line = (lang: Lang) => `• ${tr(lang, vn(r.variantId))}, ${tr(lang, `${r.questionLabel}-topshiriq`)} — ${tr(lang, STATUS_TEXT[status])}`;
      byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), line]);
    }
    if (!byUser.size) return;
    const us = await db.select({ id: users.id, tg: users.telegramId, lang: users.language }).from(users).where(inArray(users.id, [...byUser.keys()]));
    for (const u of us) {
      const lang = asLang(u.lang);
      const lines = byUser.get(u.id)!.map((f) => f(lang));
      await sendSafe(u.tg, tr(lang, lines.length > 1 ? "✅ Xabarlaringiz ko'rib chiqildi:" : "✅ Xabaringiz ko'rib chiqildi:")
        + `\n${lines.join("\n")}\n\n` + tr(lang, "Rahmat! Savollarni yaxshilashga yordam beryapsiz. Profil → Mening xabarlarim"));
    }
  } catch (e) {
    console.error("notifyResolved:", e);
  }
}

/** O'quvchi: o'z xabarlari va holati (yangisi tepada). */
export async function myReports(db: Db, userId: number) {
  const rows = await db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt), desc(reports.id)).limit(100);
  const list = await withStatus(db, rows);
  const vn = await variantNames(db);
  const items = list.map(({ r, status }) => ({
    id: r.id, variantId: r.variantId, variantName: vn(r.variantId), label: r.questionLabel,
    reason: REPORT_REASONS[r.reason as ReportReason] ?? r.reason, message: r.message,
    status, createdAt: r.createdAt, resolvedAt: r.resolvedAt, fresh: status !== "open" && !r.seenAt,
  }));
  return {
    items,
    open: items.filter((i) => i.status === "open").length,
    fixed: items.filter((i) => i.status === "fixed").length,
    fresh: items.filter((i) => i.fresh).length,
  };
}

/** Javoblar ko'rildi (yangi belgisi o'chadi). */
export async function markReportsSeen(db: Db, userId: number, now = new Date()) {
  await db.update(reports).set({ seenAt: now })
    .where(and(eq(reports.userId, userId), eq(reports.resolved, true), isNull(reports.seenAt)));
  return { ok: true };
}

/** Adminlarga yuboriladigan qisqa matn. */
export function reportText(r: { id: number; variantId: string; questionLabel: string; reason: string; message: string | null }, who: string) {
  const reason = REPORT_REASONS[r.reason as ReportReason] ?? r.reason;
  return `⚑ Xato xabari #${r.id}\n${r.variantId.toUpperCase()}, ${r.questionLabel}-topshiriq\nSabab: ${reason}${r.message ? `\nIzoh: ${r.message}` : ""}\nKimdan: ${who}\n\nHal qilingach: /resolve ${r.id}`;
}
