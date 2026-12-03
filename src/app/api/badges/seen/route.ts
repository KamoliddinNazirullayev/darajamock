import { handle } from "@/server/http";
import { markBadgesSeen } from "@/server/badges";

/** POST /api/badges/seen — yangi yutuqlar ko'rildi. */
export async function POST(req: Request) {
  return handle(req, ({ db, userId }) => markBadgesSeen(db, userId));
}
