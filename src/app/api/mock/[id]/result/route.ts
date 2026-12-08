import { handle, parseId } from "@/server/http";
import { myMockResult } from "@/server/mock-results";

/** GET /api/mock/:id/result — o'quvchining natijasi (faqat e'lon qilingandan keyin). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => myMockResult(db, userId, parseId(id)));
}
