import { handle } from "@/server/http";
import { cardsCheck } from "@/server/cards";

/** POST /api/cards/check { id, answer } — yilni tekshiradi, Leitner qutisini yangilaydi; javobdan keyin yil qaytadi. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { id?: unknown; answer?: unknown };
  return handle(req, ({ db, userId }) => cardsCheck(db, userId, body.id, body.answer));
}
