import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockPayload, setAccess } from "@/server/mock";

/** PUT /api/admin/mock/access {mode?, ids?} — kimga ko'rinadi. */
export async function PUT(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await setAccess(db, (await req.json().catch(() => ({}))) ?? {});
    return adminMockPayload(db);
  });
}
