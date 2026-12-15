import { handle } from "@/server/http";
import { surveySubmit } from "@/server/survey";

/** POST /api/survey/:id/submit — so'rovnomani yakunlash. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, ({ db, userId }) => surveySubmit(db, userId, id), { skipAccess: true });
}
