import { handle } from "@/server/http";
import { requireEditor, resolveQuestionReports } from "@/server/admin";
import { notifyResolved } from "@/server/reports";
import { defer } from "@/server/notify";

/** POST /api/admin/reports { variantId, label } — savol bo'yicha ochiq xato xabarlarini yopish. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: string; label?: string };
  return handle(req, async ({ db, userId }) => {
    await requireEditor(db, userId);
    const r = await resolveQuestionReports(db, String(body.variantId ?? ""), String(body.label ?? ""));
    defer(() => notifyResolved(db, r.ids)); // o'quvchilarga bot xabari
    return { resolved: r.resolved };
  });
}
