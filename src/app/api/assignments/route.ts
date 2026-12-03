import { handle } from "@/server/http";
import { myAssignments } from "@/server/teacher";

/** GET /api/assignments — o'quvchining uyga vazifalari va holati. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => myAssignments(db, userId));
}
