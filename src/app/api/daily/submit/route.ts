import { handle } from "@/server/http";
import { submitDaily } from "@/server/daily";

/** POST /api/daily/submit — yakunlash (qayta chaqirish xavfsiz). */
export async function POST(req: Request) {
  return handle(req, ({ db, userId }) => submitDaily(db, userId));
}
