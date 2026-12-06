import { handle } from "@/server/http";
import { groupsPayload, newTeacherToken, removeTeacher, requireAdmin } from "@/server/groups";

/** POST — yangi o'qituvchi havolasi (bir martalik). */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await newTeacherToken(db, code);
    return groupsPayload(db);
  });
}

/** DELETE — o'qituvchini va kutilayotgan havolani olib tashlash. */
export async function DELETE(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return handle(req, async ({ db, userId }) => {
    await requireAdmin(db, userId);
    await removeTeacher(db, code);
    return groupsPayload(db);
  });
}
