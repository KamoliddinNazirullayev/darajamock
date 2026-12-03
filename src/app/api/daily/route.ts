import { handle } from "@/server/http";
import { dailyOverview, setReminder, startDaily } from "@/server/daily";
import { cardsOverview } from "@/server/cards";

/** GET /api/daily — bugungi holat, streak, oxirgi natijalar, eslatma, daftar soni, sana kartochkalari. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const [d, c] = await Promise.all([dailyOverview(db, userId), cardsOverview(db, userId)]);
    return { ...d, cards: { due: c.due, fresh: c.fresh, learned: c.learned, total: c.total } };
  });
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
