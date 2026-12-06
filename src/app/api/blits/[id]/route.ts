import { handle } from "@/server/http";
import { blitsResult } from "@/server/blits";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/blits/:id — yakunlangan diagnostika natijasi va tahlili. */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, ({ db, userId }) => blitsResult(db, userId, id));
}
