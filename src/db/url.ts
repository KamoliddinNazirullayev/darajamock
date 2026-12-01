/**
 * Migratsiya/import uchun baza manzili: DATABASE_URL_UNPOOLED (Neon to'g'ridan-to'g'ri) yoki DATABASE_URL.
 * Noto'g'ri kiritilgan qiymatlarda (bo'sh, qo'shtirnoq, "psql '...'" nusxasi) tushunarli xato beradi.
 */
export function migrationDbUrl(env: Record<string, string | undefined> = process.env): { url: string; source: string } {
  const source = env.DATABASE_URL_UNPOOLED?.trim() ? "DATABASE_URL_UNPOOLED" : env.DATABASE_URL?.trim() ? "DATABASE_URL" : null;
  if (!source) {
    throw new Error(
      "DATABASE_URL topilmadi. Vercel → Settings → Environment Variables ga Neon manzilini qo'shing " +
        "(Production uchun belgilanganini tekshiring) va Redeploy qiling.",
    );
  }
  return { url: cleanDbUrl(env[source]!, source), source };
}

export function cleanDbUrl(raw: string, name = "DATABASE_URL"): string {
  let s = raw.trim();
  // Neon "psql 'postgresql://...'" ko'rinishida ham nusxalaydi
  s = s.replace(/^psql\s+/, "").replace(/^['"]|['"]$/g, "");
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new Error(`${name} yaroqli manzil emas. U postgresql://… bilan boshlanishi kerak.`);
  }
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error(`${name} postgresql://… bilan boshlanishi kerak (hozir: ${u.protocol}…)`);
  if (!u.hostname) throw new Error(`${name} da host yo'q.`);
  return s;
}

/** Logga chiqarish uchun: parolsiz "host/baza". */
export function describeDbUrl(url: string): string {
  const u = new URL(url);
  return `${u.hostname}${u.port ? `:${u.port}` : ""}${u.pathname}`;
}
