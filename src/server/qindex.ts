import { eq, ne, sql } from "drizzle-orm";
import { exams, questions } from "@/db/schema";
import type { Db } from "./attempts";

export type QIndexRow = { id: number; examId: number; variantId: string; position: number; label: string; type: string; topic: string | null };

const cache = new WeakMap<object, { fp: string; rows: QIndexRow[] }>();

/**
 * Barcha savollar ro'yxati — faqat kichik ustunlar (matn, ruscha tarjima va kalitsiz), qoralama variantlarsiz.
 * Mashq, kunlik test va blits savol tanlashda shundan foydalanadi: butun payload'ni tortish bazadan chiquvchi
 * trafikni (Neon egress) tez tugatadi. To'liq qatorlar faqat tanlanganlari uchun olinadi.
 * Jarayon xotirasida keshlanadi; har chaqiruvda faqat barmoq izi (md5) olinadi — ro'yxat o'zgarsa yangilanadi.
 */
export async function questionIndex(db: Db): Promise<QIndexRow[]> {
  const topic = sql<string | null>`${questions.payload}->>'topic'`;
  const [{ fp }] = await db
    .select({
      fp: sql<string>`md5(coalesce(string_agg(concat_ws(':', ${questions.id}, ${questions.examId}, ${exams.variantId}, ${questions.position}, ${questions.label}, ${questions.type}, ${topic}), '|' order by ${questions.id}), ''))`,
    })
    .from(questions)
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(ne(exams.status, "draft"));
  const hit = cache.get(db);
  if (hit && hit.fp === fp) return hit.rows.map((r) => ({ ...r }));
  const rows = await db
    .select({
      id: questions.id, examId: questions.examId, variantId: exams.variantId, position: questions.position,
      label: questions.label, type: questions.type, topic,
    })
    .from(questions)
    .innerJoin(exams, eq(exams.id, questions.examId))
    .where(ne(exams.status, "draft"));
  cache.set(db, { fp, rows });
  return rows.map((r) => ({ ...r }));
}
