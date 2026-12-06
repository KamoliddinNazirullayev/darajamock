import { handle } from "@/server/http";
import { blitsOverview, startBlits } from "@/server/blits";

/** GET /api/blits — oxirgi diagnostika natijasi (kalitsiz) va davom etayotgani bormi. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => blitsOverview(db, userId));
}

/** POST /api/blits — diagnostikani boshlash yoki davom ettirish (deadline serverda). */
export async function POST(req: Request) {
  return handle(req, ({ db, userId }) => startBlits(db, userId));
}
