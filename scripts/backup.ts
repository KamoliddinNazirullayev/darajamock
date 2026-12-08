/**
 * Bazaning to'liq zaxira nusxasi (JSON): backups/daraja-YYYY-MM-DDTHH-MM.json
 * Foydalanish: DATABASE_URL_UNPOOLED=... npm run db:backup   (yoki DATABASE_URL)
 * Faylda shaxsiy ma'lumotlar bor (ism, telegram id, javoblar) — repoga qo'shmang (backups/ .gitignore'da).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { migrationDbUrl, describeDbUrl } from "../src/db/url";

// Tashqi kalitlar tartibida (tiklashda shu tartibda yoziladi)
export const TABLES = [
  "exams", "questions", "invites", "users", "attempts", "answers", "reports", "question_edits",
  "notebook", "daily_tests", "practice_log", "assignments", "error_log", "events", "meta",
  "announcements", "mocks", "mock_keys", "mock_attempts", "mock_answers",
];

async function main() {
  const { url, source } = migrationDbUrl();
  const sql = postgres(url, { max: 1 });
  console.log(`Zaxira: ${describeDbUrl(url)} (${source})`);
  const data: Record<string, unknown[]> = {};
  try {
    for (const t of TABLES) {
      data[t] = await sql.unsafe(`select * from "${t}"`);
      console.log(`  ${t}: ${data[t].length}`);
    }
  } finally {
    await sql.end();
  }
  const dir = path.join(process.cwd(), "backups");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `daraja-${new Date().toISOString().slice(0, 16).replace(":", "-")}.json`);
  writeFileSync(file, JSON.stringify({ createdAt: new Date().toISOString(), tables: data }));
  console.log(`Yozildi: ${file}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
