import { handle } from "@/server/http";
import { adminExams, requireEditor } from "@/server/admin";

/** GET /api/admin — panelga ruxsat (admin/o'qituvchi) va variantlar holati. Boshqalar 403. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const { role } = await requireEditor(db, userId);
    return { role, exams: await adminExams(db) };
  });
}
