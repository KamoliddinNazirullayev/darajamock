import { handle } from "@/server/http";
import { checkPractice } from "@/server/practice";
import { logPractice } from "@/server/teacher";
import { defer } from "@/server/notify";
import { addMistake } from "@/server/daily";

/** POST /api/practice/check { variantId, label, answers } — mashq javobini tekshiradi; natija jurnalga yoziladi (uyga vazifa uchun), xato — daftarga. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { label?: unknown; answers?: unknown; variantId?: string };
  return handle(req, async ({ db, userId }) => {
    const variantId = body.variantId ?? "v07";
    const r = await checkPractice(db, variantId, body.label, body.answers, { userId });
    const ok = r.units.every((u) => u.correct);
    defer(async () => {
      await logPractice(db, userId, variantId, r.label, r.topic, ok);
      if (!ok) await addMistake(db, userId, variantId, r.label, r.topic); // xato — xatolar daftariga
    });
    return r;
  });
}
