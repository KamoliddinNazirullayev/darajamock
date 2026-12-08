import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockPayload, deleteMock, updateMock } from "@/server/mock";

/** PATCH /api/admin/mock/:id */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await updateMock(db, parseId(id), (await req.json().catch(() => ({}))) ?? {});
    return adminMockPayload(db);
  });
}

/** DELETE /api/admin/mock/:id — faqat kalit ishlatilmagan bo'lsa. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await deleteMock(db, parseId(id));
    return adminMockPayload(db);
  });
}
