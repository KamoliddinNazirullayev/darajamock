import { handle } from "@/server/http";
import { teacherGroup } from "@/server/teacher";

/** GET /api/teacher/group?code= — a'zolar, issiqlik xaritasi, vazifalar. */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code") ?? "";
  return handle(req, ({ db, userId }) => teacherGroup(db, userId, code));
}
