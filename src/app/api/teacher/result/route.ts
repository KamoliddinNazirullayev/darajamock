import { handle, parseId } from "@/server/http";
import { teacherResult } from "@/server/teacher";

/** GET /api/teacher/result?attempt= — o'quvchining natijasi (faqat o'z guruhidagi). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("attempt") ?? "";
  return handle(req, ({ db, userId }) => teacherResult(db, userId, parseId(id)));
}
