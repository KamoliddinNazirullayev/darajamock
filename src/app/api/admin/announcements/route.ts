import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { createAnnouncement, listAnnouncements } from "@/server/announce";

/** GET /api/admin/announcements — barcha e'lonlar (holati, bosilishlar). */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return { items: await listAnnouncements(db) };
  });
}

/** POST /api/admin/announcements — yangi e'lon. */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const tg = await requireAdmin(db, userId);
    const id = await createAnnouncement(db, tg, (await req.json().catch(() => ({}))) ?? {});
    return { id, items: await listAnnouncements(db) };
  });
}
