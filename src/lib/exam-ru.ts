import { z } from "zod";
import type { ExamFile, ExamQuestion } from "./exam-schema";

/**
 * Savollarning ruscha tarjimasi: data/exams/ru/vXX.json — asl variant ustiga qo'yiladigan qatlam.
 * Faqat matnlar (tuzilish, ball, kalit harflari, yillar, mavzu — asl fayldan). Berilmagan maydon
 * o'zbekcha qoladi (masalan, "2, 1, 3…" yoki "I – c" kabi variantlar tarjima talab qilmaydi).
 * Ochiq javoblar: `accepted` — ruscha qabul qilinadigan javoblar, o'zbekchasiga qo'shiladi
 * (kirill → lotin normalizatsiyasi baribir ishlaydi; bu faqat nomi farq qiladigan javoblar uchun).
 */
const str = z.string().min(1);
const closedRu = z.object({
  stem: str.optional(),
  items: z.array(str).optional(),
  options: z.object({ A: str, B: str, C: str, D: str }).partial().optional(),
  left: z.record(z.string(), str).optional(),
  right: z.record(z.string(), str).optional(),
  table: z.object({ headers: z.array(z.string()), rows: z.array(z.array(z.string())) }).optional(),
  facts: z.array(str).optional(),
}).strict();
const blockRu = z.object({
  stem: str.optional(),
  shared_options: z.record(z.string(), str).optional(),
  questions: z.record(z.string(), str).optional(),
}).strict();
const openRu = z.object({
  stem: str.optional(),
  parts: z.record(z.enum(["a", "b"]), z.object({ prompt: str.optional(), accepted: z.array(str).optional() }).strict()).optional(),
}).strict();

export const ruFileSchema = z.object({
  variant_id: z.string(),
  questions: z.record(z.string(), z.union([openRu, blockRu, closedRu])),
});
export type RuFile = z.infer<typeof ruFileSchema>;

const sameKeys = (a: object, b: object) => Object.keys(a).sort().join() === Object.keys(b).sort().join();

/** Bitta savolning ruscha nusxasi (tuzilish o'zgarmaydi; mos kelmasa — xato). */
export function translateQuestion(q: ExamQuestion, t: Record<string, any> | undefined, where: string): ExamQuestion {
  if (!t) return q;
  const fail = (m: string): never => { throw new Error(`${where}: ${m}`); };
  if (q.type === "open") {
    const r = openRu.parse(t);
    return {
      ...q,
      stem: r.stem ?? q.stem,
      parts: q.parts.map((p) => {
        const rp = r.parts?.[p.label];
        return { ...p, prompt: rp?.prompt ?? p.prompt, accepted: rp?.accepted ?? p.accepted };
      }),
    };
  }
  if (q.type === "block_matching") {
    const r = blockRu.parse(t);
    if (r.shared_options && Object.keys(r.shared_options).some((k) => !(k in q.shared_options))) fail("shared_options harflari mos emas");
    if (r.questions && Object.keys(r.questions).some((k) => !q.questions.some((s) => String(s.no) === k))) fail("questions raqamlari mos emas");
    return {
      ...q,
      stem: r.stem ?? q.stem,
      shared_options: Object.fromEntries(Object.entries(q.shared_options).map(([k, v]) => [k, { ...v, text: r.shared_options?.[k] ?? v.text }])) as typeof q.shared_options,
      questions: q.questions.map((s) => ({ ...s, stem: r.questions?.[String(s.no)] ?? s.stem })),
    };
  }
  const r = closedRu.parse(t);
  const out = { ...q, stem: r.stem ?? q.stem, options: { ...q.options, ...r.options } };
  if (r.items) {
    if (!q.items || q.items.length !== r.items.length) fail("items soni mos emas");
    out.items = q.items!.map((it, i) => (typeof it === "string" ? r.items![i] : { ...it, text: r.items![i] }));
  }
  if (r.left) { if (!q.left || !sameKeys(q.left, r.left)) fail("left kalitlari mos emas"); out.left = r.left; }
  if (r.right) { if (!q.right || !sameKeys(q.right, r.right)) fail("right kalitlari mos emas"); out.right = r.right; }
  if (r.table) {
    if (!q.table || q.table.headers.length !== r.table.headers.length || q.table.rows.length !== r.table.rows.length
      || q.table.rows.some((row, i) => row.length !== r.table!.rows[i].length)) fail("jadval o'lchami mos emas");
    out.table = r.table;
  }
  if (r.facts) { if (!q.facts || q.facts.length !== r.facts.length) fail("facts soni mos emas"); out.facts = r.facts; }
  return out;
}

const keyOf = (q: ExamQuestion) => String(q.no);

/** Variantning ruscha nusxasi. Tarjimada asl variantda yo'q savol bo'lsa — xato. */
export function translateExam(exam: ExamFile, raw: unknown): ExamFile {
  const ru = ruFileSchema.parse(raw);
  if (ru.variant_id !== exam.variant_id) throw new Error(`ru/${ru.variant_id}: variant_id ${exam.variant_id} emas`);
  const known = new Set(exam.questions.map(keyOf));
  for (const k of Object.keys(ru.questions)) if (!known.has(k)) throw new Error(`ru/${exam.variant_id}: ${k}-savol asl variantda yo'q`);
  return { ...exam, questions: exam.questions.map((q) => translateQuestion(q, ru.questions[keyOf(q)], `ru/${exam.variant_id} #${keyOf(q)}`)) };
}
