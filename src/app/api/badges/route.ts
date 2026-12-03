import { handle } from "@/server/http";
import { badges } from "@/server/badges";

/** GET /api/badges — yutuqlar (taraqqiyot bilan) va hali ko'rilmagan yangilari. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => badges(db, userId));
}
