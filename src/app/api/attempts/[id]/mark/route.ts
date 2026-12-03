import { handle, parseId } from "@/server/http";
import { setMarked } from "@/server/attempts";

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/attempts/:id/mark { label, on } — savolni "keyin qaytaman" deb belgilash. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.clone().json().catch(() => ({}))) as { label?: unknown; on?: unknown };
  return handle(req, ({ db, userId }) => setMarked(db, userId, parseId(id), body.label, body.on));
}
