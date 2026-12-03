import { handle, parseId } from "@/server/http";
import { teacherStudent } from "@/server/teacher";

/** GET /api/teacher/student?id= — o'quvchi tarixi (faqat o'z guruhidagi). */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return handle(req, ({ db, userId }) => teacherStudent(db, userId, parseId(id)));
}
