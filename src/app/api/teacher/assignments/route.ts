import { handle } from "@/server/http";
import { assignmentMessages, assignmentProgress, createAssignment } from "@/server/teacher";
import { defer, sendStatus } from "@/server/notify";

/** POST /api/teacher/assignments { code, kind: "variant"|"topic", variantId?, topic?, target?, dueDay, note? } — vazifa berish; guruhga bot xabari. */
export async function POST(req: Request) {
  const body = await req.clone().json().catch(() => ({}));
  return handle(req, async ({ db, userId }) => {
    const a = await createAssignment(db, userId, body);
    const msgs = await assignmentMessages(db, a);
    defer(async () => { for (const m of msgs) { await sendStatus(m.telegramId, m.text); await new Promise((r) => setTimeout(r, 40)); } });
    return { assignment: a, notified: msgs.length, list: await assignmentProgress(db, a.inviteCode) };
  });
}
