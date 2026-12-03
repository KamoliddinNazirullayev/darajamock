import { handle } from "@/server/http";
import { savedCheck } from "@/server/saved";

/** POST /api/saved/check { variantId, label, answers } — saqlangan savolni tekshiradi (ballga ta'sir qilmaydi). */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: unknown; label?: unknown; answers?: unknown };
  return handle(req, ({ db, userId }) => savedCheck(db, userId, body.variantId, body.label, body.answers));
}
