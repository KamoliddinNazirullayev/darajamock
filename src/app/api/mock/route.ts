import { handle } from "@/server/http";
import { currentMock, redeemMockKey } from "@/server/mock";

/** GET /api/mock — bosh sahifa kartasi (ko'rinmasa null). */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => ({ mock: await currentMock(db, userId) }));
}

/** POST /api/mock {key} — kalitni kiritish (ro'yxatdan o'tish). */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    const body = await req.json().catch(() => ({}));
    return { mock: await redeemMockKey(db, userId, body?.key) };
  });
}
