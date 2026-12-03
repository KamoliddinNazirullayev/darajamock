import { handle } from "@/server/http";
import { notebookQuestions } from "@/server/daily";

/** GET /api/notebook/questions?topic= — takrorlash uchun savollar (kalitsiz). */
export async function GET(req: Request) {
  const topic = new URL(req.url).searchParams.get("topic");
  return handle(req, ({ db, userId }) => notebookQuestions(db, userId, topic));
}
