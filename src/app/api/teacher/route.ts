import { handle } from "@/server/http";
import { teacherOverview } from "@/server/teacher";

/** GET /api/teacher — o'qituvchining guruhlari (o'qituvchi bo'lmasa 403). */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => teacherOverview(db, userId));
}
