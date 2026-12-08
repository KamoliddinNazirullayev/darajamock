import { handle, parseId } from "@/server/http";
import { mockState } from "@/server/mock";

/** GET /api/mock/attempts/:id — imtihon holati (kalitsiz). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => mockState(db, userId, parseId(id)));
}
