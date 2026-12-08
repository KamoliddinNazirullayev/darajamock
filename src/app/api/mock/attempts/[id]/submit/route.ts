import { handle, parseId } from "@/server/http";
import { mockSubmit } from "@/server/mock";

/** POST /api/mock/attempts/:id/submit — javoblar qabul qilinadi (natija keyin e'lon qilinadi). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => mockSubmit(db, userId, parseId(id)));
}
