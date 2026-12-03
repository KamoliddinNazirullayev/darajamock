import { handle } from "@/server/http";
import { adminQuestions, requireEditor } from "@/server/admin";

/** GET /api/admin/questions?variant=v07 — variant savollari kaliti bilan (faqat panel). */
export async function GET(req: Request) {
  const variant = new URL(req.url).searchParams.get("variant") ?? "v07";
  return handle(req, async ({ db, userId }) => {
    await requireEditor(db, userId);
    return adminQuestions(db, variant);
  });
}
