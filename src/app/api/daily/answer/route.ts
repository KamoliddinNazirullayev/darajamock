import { handle } from "@/server/http";
import { saveDailyAnswer } from "@/server/daily";

/** PUT /api/daily/answer { index, value } */
export async function PUT(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { index?: unknown; value?: unknown };
  return handle(req, ({ db, userId }) => saveDailyAnswer(db, userId, body.index, body.value));
}
