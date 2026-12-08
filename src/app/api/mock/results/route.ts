import { handle } from "@/server/http";
import { myMockResults } from "@/server/mock-results";

/** GET /api/mock/results — o'quvchi qatnashgan, natijasi e'lon qilingan mocklar. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => ({ results: await myMockResults(db, userId) }));
}
