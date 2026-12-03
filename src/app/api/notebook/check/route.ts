import { handle } from "@/server/http";
import { notebookCheck } from "@/server/daily";

/** POST /api/notebook/check { variantId, label, answers } — tekshiradi va daftar holatini yangilaydi. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: unknown; label?: unknown; answers?: unknown };
  return handle(req, ({ db, userId }) => notebookCheck(db, userId, body.variantId, body.label, body.answers));
}
