import { handle } from "@/server/http";
import { saveQuestion, savedKeys, savedList, unsaveQuestion } from "@/server/saved";

/** GET /api/saved — saqlangan savollar (kalitsiz); ?keys=1 — faqat kalitlar ro'yxati ("v07:12"). */
export async function GET(req: Request) {
  const keysOnly = new URL(req.url).searchParams.get("keys") === "1";
  return handle(req, ({ db, userId }) => (keysOnly ? savedKeys(db, userId).then((keys) => ({ keys })) : savedList(db, userId)));
}

/** POST { variantId, label } — saqlash. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: unknown; label?: unknown };
  return handle(req, ({ db, userId }) => saveQuestion(db, userId, body.variantId, body.label));
}

/** DELETE { variantId, label } — olib tashlash. */
export async function DELETE(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { variantId?: unknown; label?: unknown };
  return handle(req, ({ db, userId }) => unsaveQuestion(db, userId, body.variantId, body.label));
}
