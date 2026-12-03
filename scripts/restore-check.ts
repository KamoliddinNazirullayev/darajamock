/**
 * Zaxira faylini tekshiradi: xotiradagi PGlite'ga migratsiyalarni qo'llaydi, ma'lumotni yuklaydi
 * va har jadvaldagi qatorlar sonini solishtiradi. Production'ga tegmaydi.
 * Foydalanish: npm run db:restore-check -- backups/daraja-....json
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const TABLES = [
  "exams", "questions", "invites", "users", "attempts", "answers", "reports", "question_edits",
  "notebook", "daily_tests", "practice_log", "assignments", "error_log", "events", "meta",
];

export async function restoreInto(pg: PGlite, dump: { tables: Record<string, unknown[]> }) {
  await migrate(drizzle(pg) as never, { migrationsFolder: path.join(__dirname, "../drizzle") });
  const result: Record<string, { expected: number; restored: number }> = {};
  for (const t of TABLES) {
    const rows = dump.tables[t] ?? [];
    if (rows.length) await pg.query(`insert into "${t}" select * from json_populate_recordset(null::"${t}", $1::json)`, [JSON.stringify(rows)]);
    const { rows: c } = await pg.query<{ n: number }>(`select count(*)::int as n from "${t}"`);
    result[t] = { expected: rows.length, restored: c[0].n };
  }
  return result;
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Fayl kerak: npm run db:restore-check -- backups/daraja-....json");
  const dump = JSON.parse(readFileSync(file, "utf-8"));
  const res = await restoreInto(new PGlite(), dump);
  let ok = true;
  for (const [t, r] of Object.entries(res)) {
    const good = r.expected === r.restored;
    ok &&= good;
    console.log(`${good ? "✓" : "✗"} ${t}: ${r.restored}/${r.expected}`);
  }
  console.log(ok ? "Zaxira to'liq tiklanadi ✅" : "Zaxirada muammo bor ❌");
  if (!ok) process.exit(1);
}

if (require.main === module) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
