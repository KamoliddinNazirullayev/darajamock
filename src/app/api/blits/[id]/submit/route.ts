import { handle } from "@/server/http";
import { submitBlits } from "@/server/blits";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/blits/:id/submit — yakunlash (qayta chaqirish xavfsiz). */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, ({ db, userId }) => submitBlits(db, userId, id));
}
