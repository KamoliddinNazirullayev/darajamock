import { handle } from "@/server/http";
import { cardsSession } from "@/server/cards";

/** GET /api/cards/session — takrorlash seansi (≤20 kartochka, yilsiz). */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => cardsSession(db, userId));
}
