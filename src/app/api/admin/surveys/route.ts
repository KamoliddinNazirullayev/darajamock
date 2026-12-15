import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { surveyList } from "@/server/survey";

/** GET /api/admin/surveys — so'rovnomalar va ochgan/tugatganlar soni. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return { items: await surveyList(db) };
  });
}
