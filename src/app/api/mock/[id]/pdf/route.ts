import { InputFile } from "grammy";
import { eq } from "drizzle-orm";
import { mocks, users } from "@/db/schema";
import { getDb } from "@/db/client";
import { authenticate } from "@/server/auth";
import { ApiError, loadExamRows, type Db } from "@/server/attempts";
import { handle, parseId } from "@/server/http";
import { myMockResult } from "@/server/mock-results";
import { mockResultPdf } from "@/server/pdf";
import { telegramApi } from "@/server/notify";
import { displayName } from "@/lib/profile";
import { asLang, tr } from "@/lib/i18n";

export const maxDuration = 30;
type Ctx = { params: Promise<{ id: string }> };

async function build(db: Db, userId: number, mockId: number) {
  const r = await myMockResult(db, userId, mockId); // faqat qatnashchi, faqat e'lon qilingandan keyin
  const [m] = await db.select({ examId: mocks.examId }).from(mocks).where(eq(mocks.id, mockId));
  const rows = await loadExamRows(db, m.examId);
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  const lang = asLang(u.language);
  const pdf = await mockResultPdf(r, rows, { name: displayName(u), school: u.school }, lang);
  return { ...pdf, tg: u.telegramId, lang };
}

/** POST /api/mock/:id/pdf — mock natijasi PDF'ini bot orqali yuboradi. */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const { bytes, fileName, tg, lang } = await build(db, userId, parseId(id));
    const api = telegramApi();
    if (!api) throw new ApiError(503, "Bot sozlanmagan — yuklab olishdan foydalaning");
    await api.sendDocument(tg, new InputFile(Buffer.from(bytes), fileName), { caption: tr(lang, "📄 Natijangiz (taxminiy)") });
    return { ok: true, fileName };
  });
}

/** GET /api/mock/:id/pdf — to'g'ridan-to'g'ri yuklab olish (zaxira yo'l). */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const db = getDb();
    const user = await authenticate(db, req);
    const { bytes, fileName } = await build(db, user.id, parseId(id));
    return new Response(Buffer.from(bytes), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Ichki xatolik" }, { status: 500 });
  }
}
