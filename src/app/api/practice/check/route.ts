import { handle } from "@/server/http";
import { checkPractice } from "@/server/practice";

/** POST /api/practice/check { label, answers: { key: value } } — mashq javobini tekshiradi (saqlanmaydi). */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { label?: unknown; answers?: unknown; variantId?: string };
  return handle(req, ({ db }) => checkPractice(db, body.variantId ?? "v07", body.label, body.answers));
}
