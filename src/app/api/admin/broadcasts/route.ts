import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { createBroadcast, listBroadcasts } from "@/server/broadcast";

/** GET /api/admin/broadcasts — ommaviy xabarlar va auditoriyalar soni. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return listBroadcasts(db);
  });
}

/** POST /api/admin/broadcasts — yangi qoralama. */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const tg = await requireAdmin(db, userId);
    const id = await createBroadcast(db, tg, (await req.json().catch(() => ({}))) ?? {});
    return { id, ...(await listBroadcasts(db)) };
  });
}
