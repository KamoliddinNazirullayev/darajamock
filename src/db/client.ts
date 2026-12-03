import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import type { Db } from "@/server/attempts";
import { cleanDbUrl } from "./url";

let cached: Db | null = null;

/** Serverless muhitda ulanishni qayta ishlatadi; DATABASE_URL faqat birinchi so'rovda kerak. */
export function getDb(): Db {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL o'rnatilmagan");
  // DATABASE_POOL_MAX: lokal PGlite socket serveri uchun 1 (u parallel ulanishlarni bitta sessiyada aralashtiradi)
  const max = Number(process.env.DATABASE_POOL_MAX) || 3;
  cached = drizzle(postgres(cleanDbUrl(url), { max, prepare: false })) as unknown as Db;
  return cached;
}
