import { handle } from "@/server/http";
import { activeAnnouncements } from "@/server/announce";

/** GET /api/announcements — bosh sahifa e'lonlari (admin qoralamalarni ham ko'radi). */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => ({ items: await activeAnnouncements(db, userId) }));
}
