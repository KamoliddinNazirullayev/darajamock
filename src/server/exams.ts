import { and, eq, ne, sql } from "drizzle-orm";
import { attempts, exams, questions } from "@/db/schema";
import type { Db } from "./attempts";

/** v07 -> 7: variantlarni raqam bo'yicha saralash uchun. */
const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

/**
 * Bosh sahifa uchun variantlar ro'yxati (draft bo'lmaganlar) va foydalanuvchining har biridagi holati:
 * eng yaxshi ball, yakunlangan urinishlar soni, davom etayotgan urinish bormi.
 */
export async function listExams(db: Db, userId: number) {
  const rows = await db
    .select({
      id: exams.id,
      variantId: exams.variantId,
      durationMin: exams.durationMin,
      source: exams.source,
      count: sql<number>`count(${questions.id})::int`,
    })
    .from(exams)
    .leftJoin(questions, eq(questions.examId, exams.id))
    .where(ne(exams.status, "draft"))
    .groupBy(exams.id);

  const mine = await db
    .select({
      examId: attempts.examId,
      best: sql<number | null>`max(${attempts.scaledScore}) filter (where ${attempts.status} <> 'in_progress')::float`,
      done: sql<number>`count(*) filter (where ${attempts.status} <> 'in_progress')::int`,
      open: sql<number>`count(*) filter (where ${attempts.status} = 'in_progress' and ${attempts.deadlineAt} > now())::int`,
    })
    .from(attempts)
    .where(and(eq(attempts.userId, userId)))
    .groupBy(attempts.examId);
  const byExam = new Map(mine.map((m) => [m.examId, m]));

  return rows
    .map((r) => {
      const src = (r.source ?? {}) as Record<string, unknown>;
      const m = byExam.get(r.id);
      return {
        variantId: r.variantId,
        label: typeof src.label === "string" ? src.label : r.variantId.toUpperCase(),
        authors: Array.isArray(src.authors) ? (src.authors as string[]) : [],
        durationMin: r.durationMin,
        questions: r.count,
        best: m?.best ?? null,
        attempts: m?.done ?? 0,
        inProgress: (m?.open ?? 0) > 0,
      };
    })
    .sort((a, b) => num(a.variantId) - num(b.variantId));
}
