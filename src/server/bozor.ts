import { count } from "drizzle-orm";
import { users } from "@/db/schema";
import { BOZOR_GOAL, GIFTS } from "@/lib/bozor";
import { getMeta, setMeta } from "./monitor";
import { balance } from "./tilla";
import type { Db } from "./attempts";

const KEY = "bozor.open";

export async function bozorOpen(db: Db) {
  return (await getMeta<boolean>(db, KEY))?.value === true;
}

/** Bozor sahifasi: ochiq/yopiq, sovg'alar, o'quvchi balansi, ochilish maqsadi sari foydalanuvchilar soni. */
export async function bozor(db: Db, userId: number) {
  const [{ n }] = await db.select({ n: count() }).from(users);
  const b = await balance(db, userId);
  return { open: await bozorOpen(db), goal: BOZOR_GOAL, users: Number(n), gifts: GIFTS, balance: { kumush: b.kumush, tilla: b.all, olmos: b.olmos } };
}

export async function setBozorOpen(db: Db, open: boolean) {
  await setMeta(db, KEY, open);
  return { open };
}
