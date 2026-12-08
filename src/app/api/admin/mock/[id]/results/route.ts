import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockResults, computeMockResults } from "@/server/mock-results";

/** GET /api/admin/mock/:id/results — hisoblangan natijalar jadvali. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return adminMockResults(db, parseId(id));
  });
}

/** POST /api/admin/mock/:id/results — Rasch bo'yicha (qayta) hisoblash; e'lon qilingach mumkin emas. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return computeMockResults(db, parseId(id));
  });
}
