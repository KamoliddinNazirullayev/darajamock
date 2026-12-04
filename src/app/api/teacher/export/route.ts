import { InputFile } from "grammy";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { getDb } from "@/db/client";
import { authenticate } from "@/server/auth";
import { ApiError } from "@/server/attempts";
import { handle } from "@/server/http";
import { groupXlsx } from "@/server/teacher";
import { telegramApi } from "@/server/notify";
import { asLang, tr } from "@/lib/i18n";

/** POST /api/teacher/export { code } — Excel faylni o'qituvchiga bot orqali yuboradi (Telegram ichida asosiy yo'l). */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { code?: string };
  return handle(req, async ({ db, userId }) => {
    const { buffer, fileName } = await groupXlsx(db, userId, String(body.code ?? ""));
    const api = telegramApi();
    if (!api) throw new ApiError(503, "Bot sozlanmagan — yuklab olishdan foydalaning");
    const [u] = await db.select({ tg: users.telegramId, lang: users.language }).from(users).where(eq(users.id, userId));
    await api.sendDocument(u.tg, new InputFile(buffer, fileName), { caption: tr(asLang(u.lang), "📊 Guruh natijalari (taxminiy)") });
    return { ok: true, fileName };
  });
}

/** GET /api/teacher/export?code= — to'g'ridan-to'g'ri yuklab olish (zaxira yo'l). */
export async function GET(req: Request) {
  try {
    const db = getDb();
    const user = await authenticate(db, req);
    const { buffer, fileName } = await groupXlsx(db, user.id, new URL(req.url).searchParams.get("code") ?? "");
    return new Response(new Uint8Array(buffer), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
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
