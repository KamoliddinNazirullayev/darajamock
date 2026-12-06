import { handle } from "@/server/http";
import { groupsPayload, requireAdmin, updateGroup } from "@/server/groups";

/** PATCH /api/admin/groups/:code {note?, maxUses?, disabled?} */
export async function PATCH(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await updateGroup(db, code, (await req.json().catch(() => ({}))) ?? {});
    return groupsPayload(db);
  });
}
