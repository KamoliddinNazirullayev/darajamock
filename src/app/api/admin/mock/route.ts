import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { adminMockPayload, createMock } from "@/server/mock";

/** GET /api/admin/mock — ko'rinish sozlamasi, mocklar, kalitlar. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return adminMockPayload(db);
  });
}

/** POST /api/admin/mock — yangi mock. */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const id = await createMock(db, (await req.json().catch(() => ({}))) ?? {});
    return { id, ...(await adminMockPayload(db)) };
  });
}
