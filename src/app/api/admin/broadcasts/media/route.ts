import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMedia } from "@/server/broadcast";

/** GET /api/admin/broadcasts/media — admin botga yuborgan oxirgi video / dumaloq video (qoralamaga biriktirish uchun). */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const tg = await requireAdmin(db, userId);
    return { media: await adminMedia(db, tg) };
  });
}
