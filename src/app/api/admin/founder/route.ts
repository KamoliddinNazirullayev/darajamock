import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { founderStats } from "@/server/founder";

/** GET /api/admin/founder?days=7|30|90 — asoschi paneli metrikalari (faqat admin). */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const days = Number(new URL(req.url).searchParams.get("days")) || 30;
    return founderStats(db, days);
  });
}
