import { and, eq, gt } from "drizzle-orm";
import { attempts, exams } from "@/db/schema";
import { ApiError, type Db } from "./attempts";

/**
 * Qoida 1: kalit imtihon davomida chiqmaydi. O'quvchi hozir yechayotgan (vaqti tugamagan) variant savollari
 * mashq, daftar, saqlanganlar, kartochkalar, kunlik test tahlili va eski natijalarda imtihon tugaguncha yopiq.
 */
export const ACTIVE_MSG = "Bu variant bo'yicha imtihoningiz davom etmoqda — tugagandan keyin ochiladi";

export async function activeVariants(db: Db, userId: number, now = new Date()) {
  const rows = await db
    .select({ variantId: exams.variantId })
    .from(attempts)
    .innerJoin(exams, eq(attempts.examId, exams.id))
    .where(and(eq(attempts.userId, userId), eq(attempts.status, "in_progress"), gt(attempts.deadlineAt, now)));
  return new Set(rows.map((r) => r.variantId));
}

export async function assertNotActive(db: Db, userId: number, variantId: string, now = new Date()) {
  if ((await activeVariants(db, userId, now)).has(variantId)) throw new ApiError(403, ACTIVE_MSG);
}
