/**
 * Foydalanish:
 *   DATABASE_URL=... npm run import:exam -- data/exams/v07.json [--status=pilot]
 *   DATABASE_URL=... npm run import:exam -- data/exams            (papkadagi barcha *.json)
 * O'zgarmagan variantlar o'tkazib yuboriladi (barmoq izi bazada); hammasini qayta yozish: --force
 * Ruscha tarjima: data/exams/ru/vXX.json (bo'lsa avtomatik qo'shiladi; src/lib/exam-ru.ts).
 * Fayllarni sxema bo'yicha tekshiradi va bazaga yozadi (idempotent). Avval hammasi tekshiriladi:
 * bittasi xato bo'lsa, hech narsa yozilmaydi.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { prepareExam } from "../src/lib/exam-import";
import { changedExams, importExam } from "../src/db/import";
import { migrationDbUrl } from "../src/db/url";

async function main() {
  const args = process.argv.slice(2);
  const status = args.find((a) => a.startsWith("--status="))?.slice(9) ?? "pilot";
  const files = args
    .filter((a) => !a.startsWith("--"))
    .flatMap((a) => (statSync(a).isDirectory() ? readdirSync(a).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(a, f)) : [a]));
  if (!files.length) throw new Error("Fayl yoki papka kerak: npm run import:exam -- data/exams");

  const prepared = files.map((f) => {
    try {
      const ruFile = path.join(path.dirname(f), "ru", path.basename(f)); // ruscha tarjima (bo'lsa)
      const ru = existsSync(ruFile) ? JSON.parse(readFileSync(ruFile, "utf-8")) : undefined;
      return prepareExam(JSON.parse(readFileSync(f, "utf-8")), ru);
    } catch (e) {
      throw new Error(`${f}: ${e instanceof Error ? e.message : e}`);
    }
  });
  const { url } = migrationDbUrl(); // Neon: migratsiya/import pooler'siz
  const client = postgres(url, { max: 1 });
  try {
    const db = drizzle(client);
    const todo = args.includes("--force") ? prepared : await changedExams(db, prepared, status);
    console.log(`Import: ${todo.length} ta variant yoziladi, ${prepared.length - todo.length} tasi o'zgarmagan`);
    for (const p of todo) {
      const unverified = p.questions.filter((q) => !q.verified).length;
      const flagged = p.questions.filter((q) => q.flags.length).length;
      const res = await importExam(db, p, status);
      console.log(`${p.variantId}: ${p.questions.length} element, maks. xom ball ${p.maxRaw}, tekshirilmagan ${unverified}, belgilangan ${flagged} → exam_id=${res.examId}${res.keptEdited ? `, panelda tahrirlangan ${res.keptEdited} ta saqlandi` : ""}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
