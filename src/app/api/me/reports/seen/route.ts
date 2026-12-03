import { handle } from "@/server/http";
import { markReportsSeen } from "@/server/reports";

/** POST /api/me/reports/seen — javoblar ko'rildi. */
export async function POST(req: Request) {
  return handle(req, ({ db, userId }) => markReportsSeen(db, userId));
}
