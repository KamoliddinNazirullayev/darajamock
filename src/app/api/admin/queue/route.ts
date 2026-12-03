import { handle } from "@/server/http";
import { requireEditor, reviewQueue } from "@/server/admin";

/** GET /api/admin/queue — tekshiruv navbati. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireEditor(db, userId);
    return reviewQueue(db);
  });
}
