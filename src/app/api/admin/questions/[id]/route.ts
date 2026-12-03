import { eq } from "drizzle-orm";
import { exams, questions } from "@/db/schema";
import { handle, parseId } from "@/server/http";
import { adminQuestion, regradeMessages, requireEditor, saveQuestion } from "@/server/admin";
import { defer, sendSafe } from "@/server/notify";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/questions/:id — savol (kalit, izoh, tarix). */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireEditor(db, userId);
    return adminQuestion(db, parseId(id));
  });
}

/** PUT /api/admin/questions/:id — tahrir. Kalit/ball o'zgarsa variant qayta hisoblanadi va o'quvchilarga xabar boradi. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.clone().json().catch(() => ({}));
  return handle(req, async ({ db, userId }) => {
    const editor = await requireEditor(db, userId);
    const qid = parseId(id);
    const res = await saveQuestion(db, editor, qid, body);
    if (res.regraded?.changed.length) {
      const [row] = await db.select({ v: exams.variantId }).from(questions).innerJoin(exams, eq(exams.id, questions.examId)).where(eq(questions.id, qid));
      const msgs = await regradeMessages(db, row.v, res.regraded.changed);
      defer(async () => { for (const m of msgs) await sendSafe(m.telegramId, m.text); });
    }
    return {
      changed: res.changed,
      regraded: res.regraded ? { attempts: res.regraded.attempts, changed: res.regraded.changed.length } : null,
      question: await adminQuestion(db, qid),
    };
  });
}
