import { handle } from "@/server/http";
import { requireEditor, resolveQuestionReports } from "@/server/admin";

/** POST /api/admin/reports { variantId, label } — savol bo'yicha ochiq xato xabarlarini yopish. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: string; label?: string };
  return handle(req, async ({ db, userId }) => {
    await requireEditor(db, userId);
    return resolveQuestionReports(db, String(body.variantId ?? ""), String(body.label ?? ""));
  });
}
