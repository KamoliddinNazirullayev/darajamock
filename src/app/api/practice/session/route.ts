import { handle } from "@/server/http";
import { startTimedPractice } from "@/server/blits";

/**
 * POST /api/practice/session { topics: string[] | ["all"], count: 10|20|30 } — vaqtli mashq (deadline serverda, 1,5 daqiqa/savol).
 * Javob, yakunlash va natija Blits bilan umumiy: /api/blits/:id/answer, /submit, GET /api/blits/:id.
 */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { topics?: unknown; count?: unknown };
  return handle(req, ({ db, userId }) => startTimedPractice(db, userId, body.topics, body.count));
}
