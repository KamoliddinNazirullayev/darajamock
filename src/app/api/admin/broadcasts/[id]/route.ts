import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { ApiError } from "@/server/attempts";
import {
  cancelBroadcast, deleteBroadcast, getBroadcast, listBroadcasts, pumpBroadcast, startBroadcast, testBroadcast, updateBroadcast,
} from "@/server/broadcast";

export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/broadcasts/:id — holat (yuborish jarayoni). */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    return getBroadcast(db, parseId(id));
  });
}

/** PUT /api/admin/broadcasts/:id — qoralamani tahrirlash. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await updateBroadcast(db, parseId(id), (await req.json().catch(() => ({}))) ?? {});
    return listBroadcasts(db);
  });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await deleteBroadcast(db, parseId(id));
    return listBroadcasts(db);
  });
}

/**
 * POST /api/admin/broadcasts/:id {action}: test — o'zingizga sinov; start — yuborishni boshlash;
 * pump — navbatdagi qismni yuborish (admin sahifasi ochiq turganda takror chaqiriladi); cancel — to'xtatish.
 */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const tg = await requireAdmin(db, userId);
    const bid = parseId(id);
    const { action } = ((await req.json().catch(() => ({}))) ?? {}) as { action?: string };
    if (action === "test") return testBroadcast(db, bid, tg);
    if (action === "start") return startBroadcast(db, bid); // yuborishni admin sahifasi "pump" bilan olib boradi
    if (action === "pump") return pumpBroadcast(db, bid);
    if (action === "cancel") return cancelBroadcast(db, bid);
    throw new ApiError(400, "Noma'lum amal");
  });
}
