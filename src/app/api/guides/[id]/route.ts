import { InputFile } from "grammy";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { getDb } from "@/db/client";
import { authenticate } from "@/server/auth";
import { ApiError } from "@/server/attempts";
import { handle } from "@/server/http";
import { guideFile } from "@/server/guides";
import { telegramApi } from "@/server/notify";
import { track } from "@/server/monitor";
import { asLang, tr } from "@/lib/i18n";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/guides/:id — PDF'ni bot orqali foydalanuvchiga yuboradi (Telegram ichida asosiy yo'l). */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    const { bytes, fileName, title } = await guideFile(id);
    const api = telegramApi();
    if (!api) throw new ApiError(503, "Bot sozlanmagan — yuklab olishdan foydalaning");
    const [u] = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(eq(users.id, userId));
    await api.sendDocument(u.tg, new InputFile(bytes, fileName), { caption: `📚 ${title}\n${tr(asLang(u.lang), "DARAJA qo'llanmasi")}` });
    await track(db, userId, "guide_sent");
    return { ok: true };
  });
}

/** GET /api/guides/:id — to'g'ridan-to'g'ri yuklab olish (brauzer; klient Authorization bilan fetch qiladi). */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const db = getDb();
    await authenticate(db, req);
    const { bytes, fileName } = await guideFile(id);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "cache-control": "private, max-age=3600",
      },
    });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Ichki xatolik" }, { status: 500 });
  }
}
