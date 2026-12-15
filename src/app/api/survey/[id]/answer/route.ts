import { handle } from "@/server/http";
import { surveyAnswer } from "@/server/survey";

/** POST /api/survey/:id/answer {q, o, other?} — bitta savolga javob (darhol saqlanadi). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => surveyAnswer(db, userId, id, (await req.json().catch(() => ({}))) ?? {}), { skipAccess: true });
}
