import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockPayload, createKeys } from "@/server/mock";

/** POST /api/admin/mock/:id/keys {count, note} — yangi kalitlar. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const codes = await createKeys(db, parseId(id), (await req.json().catch(() => ({}))) ?? {});
    return { codes, ...(await adminMockPayload(db)) };
  });
}
