import { handle } from "@/server/http";
import { checkPractice } from "@/server/practice";
import { logPractice } from "@/server/teacher";
import { defer } from "@/server/notify";

/** POST /api/practice/check { variantId, label, answers } — mashq javobini tekshiradi; natija jurnalga yoziladi (uyga vazifa uchun). */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { label?: unknown; answers?: unknown; variantId?: string };
  return handle(req, async ({ db, userId }) => {
    const variantId = body.variantId ?? "v07";
    const r = await checkPractice(db, variantId, body.label, body.answers, { userId });
    defer(() => logPractice(db, userId, variantId, r.label, r.topic, r.units.every((u) => u.correct)));
    return r;
  });
}
