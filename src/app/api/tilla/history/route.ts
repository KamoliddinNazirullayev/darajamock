import { handle } from "@/server/http";
import { balance, history, medalsOf } from "@/server/tilla";

/** GET /api/tilla/history — balans, oxirgi mukofotlar va haftalik medallar. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => ({ balance: await balance(db, userId), ...(await history(db, userId)), medals: await medalsOf(db, userId) }));
}
