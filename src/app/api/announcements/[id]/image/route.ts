import { getDb } from "@/db/client";
import { announcementImage } from "@/server/announce";

/**
 * GET /api/announcements/:id/image?v=… — banner rasmi. <img> sarlavha yubora olmaydi, shuning uchun auth yo'q;
 * o'rniga `v` (yangilanish vaqti) mos kelishi shart. Versiyalangan URL — uzoq kesh.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response("Not found", { status: 404 });
  const img = await announcementImage(getDb(), id, new URL(req.url).searchParams.get("v"));
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.bytes), {
    headers: { "Content-Type": img.type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
