import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { handle } from "@/server/http";
import { createReport, reportText } from "@/server/reports";
import { defer, notifyAdmins } from "@/server/notify";

/** POST /api/reports { label, reason, message?, variantId? } — "Savolda xato bor". Adminlarga bot orqali xabar boradi. */
export async function POST(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as Record<string, unknown>;
  return handle(req, async ({ db, userId }) => {
    const row = await createReport(db, userId, body);
    defer(async () => {
      const [u] = await db.select().from(users).where(eq(users.id, userId));
      const who = `${u?.fullName ?? u?.firstName ?? "?"}${u?.username ? ` (@${u.username})` : ` (id ${u?.telegramId})`}`;
      await notifyAdmins(reportText(row, who));
    });
    return { ok: true, id: row.id };
  });
}
