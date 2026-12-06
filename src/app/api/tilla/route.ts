import { handle } from "@/server/http";
import { leaderboard } from "@/server/tilla";

/** GET /api/tilla?scope=uz|region|district|grade|group&period=week|all — Tilla reytingi (top-50 + o'z o'rni). */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  return handle(req, ({ db, userId }) => leaderboard(db, userId, q.get("scope"), q.get("period")));
}
