import { handle } from "@/server/http";
import { bozor } from "@/server/bozor";

/** GET /api/bozor — sovg'alar ro'yxati, balans, ochiq/yopiq. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => bozor(db, userId));
}
