import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { setBozorOpen } from "@/server/bozor";

/** PUT /api/admin/bozor {open} — Bozorni ochish/yopish (faqat admin). */
export async function PUT(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const { open } = ((await req.json().catch(() => ({}))) ?? {}) as { open?: unknown };
    return setBozorOpen(db, open === true);
  });
}
