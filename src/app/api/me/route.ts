import { handle } from "@/server/http";
import { overview, setLanguage, setShowInRating } from "@/server/me";

/** GET /api/me — natijalar tarixi va guruh reytingi. */
export async function GET(req: Request) {
  return handle(req, ({ db, userId }) => overview(db, userId));
}

/** PUT /api/me { showInRating: boolean } — reytingda ism ko'rinsinmi; { language: "uz" | "ru" } — ilova tili. */
export async function PUT(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { showInRating?: unknown; language?: unknown };
  return handle(req, ({ db, userId }) => ("language" in body ? setLanguage(db, userId, body.language) : setShowInRating(db, userId, body.showInRating)));
}
