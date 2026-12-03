import { handle } from "@/server/http";
import { myReports } from "@/server/reports";

/** GET /api/me/reports — o'quvchining "Savolda xato bor" xabarlari va holati. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => myReports(db, userId));
}
