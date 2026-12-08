import { handle, parseId } from "@/server/http";
import { startMock } from "@/server/mock";

/** POST /api/mock/:id/start — testni boshlash yoki davom ettirish. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => startMock(db, userId, parseId(id)));
}
