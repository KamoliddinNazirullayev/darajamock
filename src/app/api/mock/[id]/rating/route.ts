import { handle, parseId } from "@/server/http";
import { mockRating } from "@/server/mock-results";

/** GET /api/mock/:id/rating — mock reytingi (qatnashchilar uchun, e'lon qilingandan keyin). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => mockRating(db, userId, parseId(id)));
}
