import { handle } from "@/server/http";
import { notebookOverview } from "@/server/daily";

/** GET /api/notebook — xatolar daftari: soni, mavzular, ro'yxat. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => notebookOverview(db, userId));
}
