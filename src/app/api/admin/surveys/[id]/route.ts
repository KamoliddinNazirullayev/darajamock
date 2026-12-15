import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { surveyResults, type SurveyFilter } from "@/server/survey";

/** GET /api/admin/surveys/:id?segment=&status=finished|unfinished&q1= — natijalar (filtrlar bilan). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sp = new URL(req.url).searchParams;
  const f = { segment: sp.get("segment") || null, status: sp.get("status") || null, q1: sp.get("q1") || null } as SurveyFilter;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return surveyResults(db, id, f);
  });
}
