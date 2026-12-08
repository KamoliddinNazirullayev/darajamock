import { and, eq, isNull, notInArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { exams, questions } from "./schema";
import type { PreparedExam } from "@/lib/exam-import";

/** Variantni bazaga yozadi (qayta ishga tushirilsa yangilaydi: idempotent). */
export async function importExam(db: PgDatabase<PgQueryResultHKT>, prepared: PreparedExam, status = "pilot") {
  return db.transaction(async (tx) => {
    const values = {
      variantId: prepared.variantId,
      title: prepared.title,
      // haftalik mock varianti har deploy'da ham yashirin qoladi
      status: prepared.hidden ? "draft" : status,
      source: prepared.source,
      maxRaw: prepared.maxRaw.toFixed(2),
    };
    const [exam] = await tx
      .insert(exams)
      .values(values)
      .onConflictDoUpdate({ target: exams.variantId, set: values })
      .returning({ id: exams.id });

    // Panelda tahrirlangan (edited_at bor) qatorlar saqlanadi: baza — asosiy manba.
    // Qolganlari JSON'dan yangilanadi; JSON'da yo'q pozitsiyalar (tahrirlanmagan bo'lsa) o'chiriladi.
    const positions = prepared.questions.map((q) => q.position);
    await tx.delete(questions).where(and(eq(questions.examId, exam.id), isNull(questions.editedAt), notInArray(questions.position, positions)));
    let kept = 0;
    for (const q of prepared.questions) {
      const row = {
        examId: exam.id, position: q.position, label: q.label, type: q.type,
        payload: q.payload, answerKey: q.answerKey, flags: q.flags, verified: q.verified,
      };
      const res = await tx
        .insert(questions)
        .values(row)
        .onConflictDoUpdate({
          target: [questions.examId, questions.position],
          set: { label: row.label, type: row.type, payload: row.payload, answerKey: row.answerKey, flags: row.flags, verified: row.verified },
          setWhere: isNull(questions.editedAt),
        })
        .returning({ id: questions.id });
      if (!res.length) {
        kept++;
        // tahrirlangan savol: o'zbekcha matn/kalit saqlanadi, faqat ruscha tarjima va ruscha javoblar yangilanadi
        const ru = (q.payload as { ru?: unknown }).ru;
        if (ru) {
          const [cur] = await tx.select({ answerKey: questions.answerKey }).from(questions)
            .where(and(eq(questions.examId, exam.id), eq(questions.position, q.position)));
          let answerKey = cur?.answerKey as any;
          if (q.type === "open" && answerKey?.parts) {
            const fresh = (q.answerKey as any).parts as Array<{ label: string; accepted: string[] }>;
            answerKey = { ...answerKey, parts: answerKey.parts.map((p: { label: string; accepted: string[] }) => ({ ...p, accepted: [...new Set([...p.accepted, ...(fresh.find((f) => f.label === p.label)?.accepted ?? [])])] })) };
          }
          await tx.update(questions)
            .set({ payload: sql`${questions.payload} || jsonb_build_object('ru', ${JSON.stringify(ru)}::jsonb)`, answerKey })
            .where(and(eq(questions.examId, exam.id), eq(questions.position, q.position)));
        }
      }
    }
    return { examId: exam.id, questions: prepared.questions.length, keptEdited: kept };
  });
}
