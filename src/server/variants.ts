import { ne } from "drizzle-orm";
import { exams } from "@/db/schema";
import { variantNameMap } from "@/lib/variants";
import type { Db } from "./attempts";

/** Serverda (PDF, bot xabarlari): variantId → "N-variant". */
export async function variantNames(db: Db) {
  const rows = await db.select({ id: exams.variantId }).from(exams).where(ne(exams.status, "draft"));
  const map = variantNameMap(rows.map((r) => r.id));
  return (id: string | null | undefined) => (id ? map.get(id) ?? id.toUpperCase() : "");
}
