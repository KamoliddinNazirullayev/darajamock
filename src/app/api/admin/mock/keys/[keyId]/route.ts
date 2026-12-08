import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockPayload, revokeKey } from "@/server/mock";

/** DELETE /api/admin/mock/keys/:keyId — kalitni bekor qilish. */
export async function DELETE(req: Request, { params }: { params: Promise<{ keyId: string }> }) {
  const { keyId } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await revokeKey(db, parseId(keyId));
    return adminMockPayload(db);
  });
}
