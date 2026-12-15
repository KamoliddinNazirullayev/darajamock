import { handle } from "@/server/http";
import { surveyState } from "@/server/survey";

/** GET /api/survey/:id — so'rovnoma savollari va o'quvchining javoblari (taklif kodisiz ham ochiladi). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, ({ db, userId }) => surveyState(db, userId, id), { skipAccess: true });
}
