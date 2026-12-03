import { handle } from "@/server/http";
import { listExams } from "@/server/exams";

/** GET /api/exams — variantlar ro'yxati va foydalanuvchining har biridagi holati. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => listExams(db, userId));
}
