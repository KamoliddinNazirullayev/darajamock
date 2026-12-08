import { handle, parseId } from "@/server/http";
import { requireAdmin } from "@/server/groups";
import { deleteAnnouncement, listAnnouncements, updateAnnouncement } from "@/server/announce";

/** PATCH /api/admin/announcements/:id — o'zgartirish (faqat yuborilgan maydonlar). */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await updateAnnouncement(db, parseId(id), (await req.json().catch(() => ({}))) ?? {});
    return { items: await listAnnouncements(db) };
  });
}

/** DELETE /api/admin/announcements/:id */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await deleteAnnouncement(db, parseId(id));
    return { items: await listAnnouncements(db) };
  });
}
