import { handle } from "@/server/http";
import { practiceSet } from "@/server/practice";

/** GET /api/practice?topic=jahon_orta&variant=v07 — mavzular ro'yxati va tanlangan mavzu savollari (kalitsiz). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  return handle(req, ({ db }) => practiceSet(db, url.searchParams.get("variant") ?? "v07", url.searchParams.get("topic")));
}
