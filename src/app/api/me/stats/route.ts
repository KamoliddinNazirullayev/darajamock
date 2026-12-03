import { handle } from "@/server/http";
import { myStats } from "@/server/mystats";

/** GET /api/me/stats — shaxsiy statistika (bo'limlar, mavzular, o'sish, faollik). */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => myStats(db, userId));
}
