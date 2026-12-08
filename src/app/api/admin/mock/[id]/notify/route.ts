import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockResults, notifyMockResults } from "@/server/mock-results";

export const maxDuration = 60;

/** POST /api/admin/mock/:id/notify — yuborilmay qolgan natija xabarlarini qayta yuborish. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const sent = await notifyMockResults(db, parseId(id));
    return { sent, ...(await adminMockResults(db, parseId(id))) };
  });
}
