import { eq } from "drizzle-orm";
import { exams } from "@/db/schema";
import { gradeUnits } from "@/lib/scoring";
import { TOPIC_IDS, topicLabel } from "@/lib/topics";
import { ApiError, loadExamRows, unitIndex, type Db } from "./attempts";
import { unitsFromRows } from "./units";

/**
 * Mashq rejimi: vaqtsiz, mavzu bo'yicha. Javoblar saqlanmaydi va ballga kirmaydi.
 * Savollar kalitsiz beriladi; to'g'ri javob faqat foydalanuvchi o'z javobini yuborgandan keyin
 * (natija sahifasidagi kabi, asosiy variant) ko'rsatiladi.
 */
async function examRows(db: Db, variantId: string) {
  const [exam] = await db.select().from(exams).where(eq(exams.variantId, variantId));
  if (!exam || exam.status === "draft") throw new ApiError(404, "Imtihon topilmadi");
  return loadExamRows(db, exam.id);
}

export async function practiceSet(db: Db, variantId: string, topic: string | null) {
  const rows = await examRows(db, variantId);
  const counts = new Map<string, number>();
  for (const r of rows) {
    const t = ((r.payload as any).topic as string | null) ?? "other";
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const topics = [...counts.entries()]
    .map(([id, count]) => ({ id, label: topicLabel(id), count }))
    .sort((a, b) => (TOPIC_IDS as readonly string[]).indexOf(a.id) - (TOPIC_IDS as readonly string[]).indexOf(b.id));
  const picked = topic ? rows.filter((r) => (((r.payload as any).topic as string | null) ?? "other") === topic) : [];
  return {
    variantId,
    topics,
    questions: picked.map((r) => ({ position: r.position, label: r.label, type: r.type, payload: r.payload })),
  };
}

/** Bitta topshiriq javoblarini tekshiradi: { "36a": "...", "36b": "..." } yoki { "12": "B" }. */
export async function checkPractice(db: Db, variantId: string, label: unknown, given: unknown) {
  if (typeof label !== "string" || !given || typeof given !== "object") throw new ApiError(400, "label va answers kerak");
  const rows = await examRows(db, variantId);
  const index = unitIndex(rows);
  const units = unitsFromRows(rows).filter((u) => index.get(u.key)?.label === label);
  if (!units.length) throw new ApiError(400, "Topshiriq topilmadi");
  const map: Record<string, string> = {};
  for (const u of units) {
    const v = (given as Record<string, unknown>)[u.key];
    if (typeof v === "string" && v.trim()) map[u.key] = v.slice(0, 200);
  }
  if (!Object.keys(map).length) throw new ApiError(400, "Avval javob bering");
  const graded = gradeUnits(units, map);
  return {
    label,
    units: graded.units.map((r, i) => {
      const u = units[i];
      return { key: r.key, given: r.given, correct: r.correct, expected: u.kind === "choice" ? u.correct : u.part.accepted[0] };
    }),
  };
}
