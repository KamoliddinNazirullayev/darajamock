import { getDb } from "@/db/client";
import { dailyJob } from "@/server/cron";
import { reportErrorSafe } from "@/server/monitor";

/**
 * GET /api/cron/daily — Vercel Cron (vercel.json), har kuni 09:00 Toshkent.
 * CRON_SECRET o'rnatilgan bo'lsa Vercel "Authorization: Bearer <CRON_SECRET>" yuboradi va faqat shu qabul qilinadi.
 * O'rnatilmagan bo'lsa faqat Vercel cron user-agent'i qabul qilinadi (vazifa idempotent: begona chaqiruv zarar qilmaydi).
 */
export const maxDuration = 60; // eslatmalar ko'p bo'lsa

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const ok = secret
    ? req.headers.get("authorization") === `Bearer ${secret}`
    : (req.headers.get("user-agent") ?? "").startsWith("vercel-cron");
  if (!ok) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return Response.json(await dailyJob(getDb()));
  } catch (e) {
    console.error("CRON XATOSI:", e);
    await reportErrorSafe(getDb, "GET /api/cron/daily", e);
    return Response.json({ error: "cron failed" }, { status: 500 });
  }
}
