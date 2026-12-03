import { and, desc, eq, gt, sql } from "drizzle-orm";
import { exams, questions, reports, users } from "@/db/schema";
import { ApiError, type Db } from "./attempts";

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

export async function resolveReport(db: Db, id: number) {
  const rows = await db.update(reports).set({ resolved: true }).where(eq(reports.id, id)).returning({ id: reports.id });
  return rows.length > 0;
}

/** Adminlarga yuboriladigan qisqa matn. */
export function reportText(r: { id: number; variantId: string; questionLabel: string; reason: string; message: string | null }, who: string) {
  const reason = REPORT_REASONS[r.reason as ReportReason] ?? r.reason;
  return `⚑ Xato xabari #${r.id}\n${r.variantId.toUpperCase()}, ${r.questionLabel}-topshiriq\nSabab: ${reason}${r.message ? `\nIzoh: ${r.message}` : ""}\nKimdan: ${who}\n\nHal qilingach: /resolve ${r.id}`;
}
