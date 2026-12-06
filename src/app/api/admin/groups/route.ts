import { handle } from "@/server/http";
import { createGroup, groupsPayload, requireAdmin } from "@/server/groups";

/** GET /api/admin/groups */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return groupsPayload(db);
  });
}

/** POST /api/admin/groups {note, maxUses} — yangi guruh (taklif kodi). */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const tg = await requireAdmin(db, userId);
    const body = await req.json().catch(() => ({}));
    const code = await createGroup(db, tg, body ?? {});
    return { code, ...(await groupsPayload(db)) };
  });
}
