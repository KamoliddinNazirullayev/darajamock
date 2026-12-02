import { handle, parseId } from "@/server/http";
import { submitAttempt } from "@/server/attempts";
import { defer, notifyResult } from "@/server/notify";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/attempts/:id/submit — imtihonni yakunlaydi va natijani qaytaradi (qayta chaqirish xavfsiz). */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const r = await submitAttempt(db, userId, parseId(id));
    defer(() => notifyResult(db, r.attemptId)); // bir marta yuboriladi (notified_at)
    return r;
  });
}
