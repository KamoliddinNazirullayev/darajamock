import { handle } from "@/server/http";
import { saveBlitsAnswer } from "@/server/blits";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/blits/:id/answer { index, value } */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.clone().json().catch(() => ({}))) as { index?: unknown; value?: unknown };
  return handle(req, ({ db, userId }) => saveBlitsAnswer(db, userId, id, body.index, body.value));
}
