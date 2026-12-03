import { handle } from "@/server/http";
import { cardsOverview } from "@/server/cards";

/** GET /api/cards — sana kartochkalari: jami, o'rganilgan, bugun takrorlash, yangi. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => cardsOverview(db, userId));
}
