import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { resetMyActivity } from "@/server/reset";

/** POST /api/admin/reset-me — admin o'z natijalari va faolligini tozalaydi (faqat o'zi, boshqalar emas). */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return resetMyActivity(db, userId);
  });
}
