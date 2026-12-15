import { ApiError } from "./attempts";
import { getDb } from "@/db/client";
import { authenticate } from "./auth";
import type { Db } from "./attempts";
import { reportErrorSafe } from "./monitor";
import { defer } from "./notify";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Barcha route'lar uchun umumiy: auth + xatolarni JSON ga o'girish. */
export async function handle(req: Request, fn: (ctx: { db: Db; userId: number }) => Promise<unknown>, opts: { skipAccess?: boolean } = {}) {
  try {
    const db = getDb();
    const user = await authenticate(db, req, opts);
    return json(await fn({ db, userId: user.id }));
  } catch (e) {
    if (e instanceof ApiError) {
      const fields = (e as ApiError & { fields?: Record<string, string> }).fields;
      return json(fields ? { error: e.message, fields } : { error: e.message }, e.status);
    }
    console.error(e);
    const route = `${req.method} ${new URL(req.url).pathname}`;
    defer(() => reportErrorSafe(getDb, route, e)); // adminlarga (10 daqiqada bir imzo)
    return json({ error: "Ichki xatolik" }, 500);
  }
}

export function parseId(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, "Noto'g'ri identifikator");
  return n;
}
