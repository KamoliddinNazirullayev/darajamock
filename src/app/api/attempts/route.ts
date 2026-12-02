import { handle } from "@/server/http";
import { startAttempt } from "@/server/attempts";
import { defer, notifyStarted } from "@/server/notify";

/** POST /api/attempts  { "variantId": "v07" } — imtihonni boshlaydi yoki davom ettiradi. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: string };
  return handle(req, async ({ db, userId }) => {
    const r = await startAttempt(db, userId, body.variantId ?? "v07");
    if (!r.resumed) defer(() => notifyStarted(db, userId, r.deadlineAt));
    return r;
  });
}
