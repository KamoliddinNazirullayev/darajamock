import { createHash } from "node:crypto";
import { and, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { exams, meta, questions } from "./schema";
import type { PreparedExam } from "@/lib/exam-import";

type Db = PgDatabase<PgQueryResultHKT>;

/** Quyidagi yozish mantig'i o'zgarsa oshiring — hamma variant bir marta qayta yoziladi. */
const IMPORT_VERSION = 1;
const hashKey = (variantId: string) => `import.${variantId}`;
/** Bazaga yoziladigan hamma narsaning barmoq izi (matn, kalit, ruscha, holat). */
const hashOf = (p: PreparedExam, status: string) => createHash("sha256").update(JSON.stringify([IMPORT_VERSION, status, p])).digest("hex");

/**
 * Faqat o'zgargan variantlar: barmoq izi (`meta` import.<variant>) bir xil va variant bazada bo'lsa — o'tkazib yuboriladi.
 * Har deploy'da hamma savolni okean ortidagi bazaga qayta yozish deploy'ni 15+ daqiqaga cho'zgan edi (2026-12).
 */
export async function changedExams(db: Db, prepared: PreparedExam[], status = "pilot") {
  if (!prepared.length) return [];
  const ids = prepared.map((p) => p.variantId);
  const hashes = new Map((await db.select({ k: meta.key, v: meta.value }).from(meta).where(inArray(meta.key, ids.map(hashKey)))).map((r) => [r.k, r.v]));
  const present = new Set((await db.select({ v: exams.variantId }).from(exams).where(inArray(exams.variantId, ids))).map((r) => r.v));
  return prepared.filter((p) => !present.has(p.variantId) || hashes.get(hashKey(p.variantId)) !== hashOf(p, status));
}

/** Variantni bazaga yozadi (qayta ishga tushirilsa yangilaydi: idempotent). */
export async function importExam(db: Db, prepared: PreparedExam, status = "pilot") {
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
    // bitta so'rovda hammasi: har savolga alohida borib kelish (AQSh ↔ Germaniya) deploy'ni daqiqalab cho'zardi
    const x = (c: string) => sql.raw(`excluded.${c}`);
    const written = prepared.questions.length ? await tx
      .insert(questions)
      .values(prepared.questions.map((q) => ({
        examId: exam.id, position: q.position, label: q.label, type: q.type,
        payload: q.payload, answerKey: q.answerKey, flags: q.flags, verified: q.verified,
      })))
      .onConflictDoUpdate({
        target: [questions.examId, questions.position],
        set: { label: x("label"), type: x("type"), payload: x("payload"), answerKey: x("answer_key"), flags: x("flags"), verified: x("verified") },
        setWhere: isNull(questions.editedAt),
      })
      .returning({ position: questions.position }) : [];
    const done = new Set(written.map((r) => r.position));
    const kept = prepared.questions.filter((q) => !done.has(q.position));
    for (const q of kept) {
      // tahrirlangan savol: o'zbekcha matn/kalit saqlanadi, faqat ruscha tarjima va ruscha javoblar yangilanadi
      const ru = (q.payload as { ru?: unknown }).ru;
      if (!ru) continue;
      const at = and(eq(questions.examId, exam.id), eq(questions.position, q.position));
      const [cur] = await tx.select({ answerKey: questions.answerKey }).from(questions).where(at);
      let answerKey = cur?.answerKey as any;
      if (q.type === "open" && answerKey?.parts) {
        const fresh = (q.answerKey as any).parts as Array<{ label: string; accepted: string[] }>;
        answerKey = { ...answerKey, parts: answerKey.parts.map((p: { label: string; accepted: string[] }) => ({ ...p, accepted: [...new Set([...p.accepted, ...(fresh.find((f) => f.label === p.label)?.accepted ?? [])])] })) };
      }
      await tx.update(questions)
        .set({ payload: sql`${questions.payload} || jsonb_build_object('ru', ${JSON.stringify(ru)}::jsonb)`, answerKey })
        .where(at);
    }
    const hash = { key: hashKey(prepared.variantId), value: hashOf(prepared, status), updatedAt: new Date() };
    await tx.insert(meta).values(hash).onConflictDoUpdate({ target: meta.key, set: hash });
    return { examId: exam.id, questions: prepared.questions.length, keptEdited: kept.length };
  });
}
