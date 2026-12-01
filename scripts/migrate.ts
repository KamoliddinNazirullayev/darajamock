/**
 * Migratsiyalarni qo'llaydi (drizzle/). drizzle-kit migrate o'rniga: u ulanish xatolarini yashiradi,
 * bu skript esa sababini aniq yozadi (deploy loglarida ko'rinadi).
 * Foydalanish: DATABASE_URL=... npm run db:migrate
 */
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { describeDbUrl, migrationDbUrl } from "../src/db/url";

async function main() {
  const { url, source } = migrationDbUrl();
  console.log(`Migratsiya: ${describeDbUrl(url)} (${source})`);
  const client = postgres(url, { max: 1, onnotice: () => {}, connect_timeout: 15 });
  try {
    await migrate(drizzle(client), { migrationsFolder: path.join(__dirname, "../drizzle") });
    console.log("Migratsiyalar qo'llandi.");
  } finally {
    await client.end({ timeout: 5 });
  }
}

main().catch((err: any) => {
  // drizzle xatoni "Failed query: ..." bilan o'raydi; asl sabab (tarmoq, parol) cause ichida
  const e = err?.cause ?? err;
  const code = e?.code ? ` [${e.code}]` : "";
  const hint =
    e?.code === "ECONNREFUSED" || e?.code === "ENOTFOUND" ? " — host noto'g'ri yoki baza manzili to'liq nusxalanmagan." :
    e?.code === "28P01" ? " — parol noto'g'ri: Neon'dan manzilni qayta nusxalang." :
    e?.code === "3D000" ? " — bunday baza nomi yo'q (manzil oxiridagi /neondb ni tekshiring)." :
    e?.code === "CONNECT_TIMEOUT" ? " — bazaga ulanib bo'lmadi (Neon loyihasi yoqilganmi?)." : "";
  console.error(`MIGRATSIYA XATOSI${code}: ${e instanceof Error ? e.message : e}${hint}`);
  process.exit(1);
});
