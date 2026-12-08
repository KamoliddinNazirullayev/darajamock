import { handle, parseId } from "@/server/http";
import { clickAnnouncement } from "@/server/announce";

/** POST /api/announcements/:id/click — bosilishlar soni (statistika). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db }) => {
    await clickAnnouncement(db, parseId(id));
    return { ok: true };
  });
}
