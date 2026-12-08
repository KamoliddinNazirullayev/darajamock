import { handle, parseId } from "@/server/http";
import { ApiError } from "@/server/attempts";
import { mockSaveAnswer } from "@/server/mock";

/** PUT /api/mock/attempts/:id/answer {key, value} */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.key !== "string" || typeof body.value !== "string") throw new ApiError(400, "key va value kerak");
    return mockSaveAnswer(db, userId, parseId(id), body.key, body.value);
  });
}
