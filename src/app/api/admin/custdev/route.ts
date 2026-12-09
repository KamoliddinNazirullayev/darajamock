import { InputFile } from "grammy";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { getDb } from "@/db/client";
import { authenticate } from "@/server/auth";
import { ApiError } from "@/server/attempts";
import { handle } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { custdevXlsx } from "@/server/custdev";
import { telegramApi } from "@/server/notify";

/** POST /api/admin/custdev — CustDev Excel'ini (segmentlar, mijozlar bazasi, savollar) adminga bot orqali yuboradi. */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    const { buffer, fileName, counts, total } = await custdevXlsx(db);
    const api = telegramApi();
    if (!api) throw new ApiError(503, "Bot sozlanmagan — yuklab olishdan foydalaning");
    const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
    await api.sendDocument(u.tg, new InputFile(buffer, fileName), {
      caption: `🗂 CustDev ro'yxati: ${total} kishi\nFaol ${counts.active} · Bir marta ${counts.once} · Faqat start ${counts.start} · Ustozlar ${counts.teacher}`,
    });
    return { ok: true, fileName, counts, total };
  });
}

/** GET /api/admin/custdev — to'g'ridan-to'g'ri yuklab olish (zaxira yo'l). */
export async function GET(req: Request) {
  try {
    const db = getDb();
    const user = await authenticate(db, req);
    await requireAdmin(db, user.id);
    const { buffer, fileName } = await custdevXlsx(db);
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
