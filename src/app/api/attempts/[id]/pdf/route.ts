import { InputFile } from "grammy";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { getDb } from "@/db/client";
import { authenticate } from "@/server/auth";
import { ApiError, getResult, type Db } from "@/server/attempts";
import { handle, parseId } from "@/server/http";
import { assertNotActive } from "@/server/guard";
import { resultPdf } from "@/server/pdf";
import { telegramApi } from "@/server/notify";
import { displayName } from "@/lib/profile";
import { asLang, tr } from "@/lib/i18n";

type Ctx = { params: Promise<{ id: string }> };

async function build(db: Db, userId: number, attemptId: number) {
  const r = await getResult(db, userId, attemptId); // faqat o'z urinishi, faqat yakunlangan
  await assertNotActive(db, userId, r.variantId); // qayta topshirilayotgan variant — kalitlar yopiq
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  const lang = asLang(u.language);
  const pdf = await resultPdf(r, { name: displayName(u), school: u.school }, new Date(), lang);
  return { ...pdf, tg: u.telegramId, lang };
}

/** POST /api/attempts/:id/pdf — natija PDF'ini bot orqali foydalanuvchiga yuboradi (Telegram ichida asosiy yo'l). */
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

/** GET /api/attempts/:id/pdf — to'g'ridan-to'g'ri yuklab olish (zaxira yo'l, brauzer). */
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
