import { and, eq, isNull } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Db } from "./attempts";

/**
 * Trafik manbalari: har bir tarqatish joyi uchun alohida havola — `t.me/<bot>?start=src_kanal`
 * (yoki Mini App `startapp=src_kanal`). Foydalanuvchiga birinchi kelgan manbasi yoziladi va keyin o'zgarmaydi.
 * Taklif (guruh) havolasi bilan kelgan, manbasi yo'q foydalanuvchi — "guruh".
 */
export { SOURCE_PREFIX, parseSource, cleanSourceName } from "@/lib/source";
import { SOURCE_PREFIX } from "@/lib/source";

/** Birinchi manba (bor bo'lsa — o'zgartirmaydi). */
export async function setSource(db: Db, userId: number, source: string) {
  await db.update(users).set({ source }).where(and(eq(users.id, userId), isNull(users.source)));
}

export const sourceLink = (bot: string | null, name: string) => (bot ? `https://t.me/${bot}?start=${SOURCE_PREFIX}${name}` : null);
