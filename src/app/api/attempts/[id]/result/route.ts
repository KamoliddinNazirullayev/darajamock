import { handle, parseId } from "@/server/http";
import { getResult } from "@/server/attempts";
import { assertNotActive } from "@/server/guard";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/attempts/:id/result — yakunlangan urinish natijasi, to'g'ri javoblar bilan. */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const r = await getResult(db, userId, parseId(id));
    // shu variantni qayta topshirayotgan bo'lsa — eski natijadagi kalitlar imtihon tugaguncha yopiq
    await assertNotActive(db, userId, r.variantId);
    return r;
  });
}
