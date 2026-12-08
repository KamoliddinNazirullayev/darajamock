import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { publishMockResults } from "@/server/mock-results";

export const maxDuration = 60; // xabarlar fonda (after)

/** POST /api/admin/mock/:id/publish — natijalarni e'lon qilish (o'quvchilarga bot xabari fonda). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return publishMockResults(db, parseId(id));
  });
}
