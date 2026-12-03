import { handle } from "@/server/http";
import { dailyOverview, setReminder, startDaily } from "@/server/daily";

/** GET /api/daily — bugungi holat, streak, oxirgi natijalar, eslatma, daftar soni. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => dailyOverview(db, userId));
}

/** POST /api/daily — bugungi testni boshlash/davom ettirish (deadline serverda). */
export async function POST(req: Request) {
  return handle(req, ({ db, userId }) => startDaily(db, userId));
}

/** PUT /api/daily { reminder: boolean } — bot eslatmasi. */
export async function PUT(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { reminder?: unknown };
  return handle(req, ({ db, userId }) => setReminder(db, userId, body.reminder));
}
