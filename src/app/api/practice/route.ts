import { handle } from "@/server/http";
import { practiceSet } from "@/server/practice";

/** GET /api/practice?topic=jahon_orta[&variant=v07] — mavzular va tanlangan mavzu savollari (kalitsiz); variant berilmasa barcha variantlardan. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  return handle(req, ({ db, userId }) => practiceSet(db, url.searchParams.get("variant"), url.searchParams.get("topic"), { userId }));
}
