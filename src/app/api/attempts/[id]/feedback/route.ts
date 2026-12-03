import { handle, parseId } from "@/server/http";
import { getFeedback, saveFeedback } from "@/server/feedback";
import { defer, notifyAdmins } from "@/server/notify";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/attempts/:id/feedback — o'quvchining shu urinishga bergan fikri (yo'q bo'lsa null). */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, ({ db, userId }) => getFeedback(db, userId, parseId(id)).then((feedback) => ({ feedback })));
}

/** PUT /api/attempts/:id/feedback { rating: 1..5, tags?: string[], comment?: string } */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.clone().json().catch(() => ({}));
  return handle(req, async ({ db, userId }) => {
    const { feedback, alert } = await saveFeedback(db, userId, parseId(id), body);
    if (alert) defer(() => notifyAdmins(alert));
    return { feedback };
  });
}
