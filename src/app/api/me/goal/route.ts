import { handle } from "@/server/http";
import { myGoal, setGoal } from "@/server/goal";

/** GET /api/me/goal — maqsad, joriy daraja, haftalik reja. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => myGoal(db, userId));
}

/** PUT /api/me/goal { level: "A+".."C" | null, examDate: "YYYY-MM-DD" | null } */
export async function PUT(req: Request) {
  const body = await req.clone().json().catch(() => ({}));
  return handle(req, ({ db, userId }) => setGoal(db, userId, body));
}
