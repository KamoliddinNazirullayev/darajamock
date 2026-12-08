import { handle, parseId } from "@/server/http";
import { mockSetMarked } from "@/server/mock";

/** PUT /api/mock/attempts/:id/mark {label, on} */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const body = await req.json().catch(() => ({}));
    return mockSetMarked(db, userId, parseId(id), body?.label, body?.on);
  });
}
