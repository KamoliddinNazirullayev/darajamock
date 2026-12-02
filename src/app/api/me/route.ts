import { handle } from "@/server/http";
import { overview, setShowInRating } from "@/server/me";

/** GET /api/me — natijalar tarixi va guruh reytingi. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => overview(db, userId));
}

/** PUT /api/me { showInRating: boolean } — reytingda ism ko'rinsinmi. */
export async function PUT(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { showInRating?: unknown };
  return handle(req, ({ db, userId }) => setShowInRating(db, userId, body.showInRating));
}
