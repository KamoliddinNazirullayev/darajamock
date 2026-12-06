import { handle } from "@/server/http";
import { listGuides } from "@/server/guides";

/** GET /api/guides — qo'llanmalar ro'yxati (bo'limlar bo'yicha). */
export async function GET(req: Request) {
  return handle(req, async () => ({ sections: await listGuides() }));
}
