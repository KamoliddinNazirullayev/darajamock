import { handle } from "@/server/http";
import { createParentCode, parentOverview, removeParent, CODE_PREFIX } from "@/server/parents";
import { botUsername } from "@/server/botname";

const withLink = async <T extends { code: { code: string } | null }>(o: T) => {
  const u = o.code ? await botUsername() : null;
  return { ...o, link: o.code && u ? `https://t.me/${u}?start=${CODE_PREFIX}${o.code.code}` : null, startCommand: o.code ? `/start ${CODE_PREFIX}${o.code.code}` : null };
};

/** GET /api/parents — ulangan ota-onalar va amaldagi havola. */
export async function GET(req: Request) {
  return handle(req, async ({ db, userId }) => withLink(await parentOverview(db, userId)));
}

/** POST /api/parents — yangi havola (7 kun). */
export async function POST(req: Request) {
  return handle(req, async ({ db, userId }) => {
    await createParentCode(db, userId);
    return withLink(await parentOverview(db, userId));
  });
}

/** DELETE /api/parents { id } — ota-onani uzish. */
export async function DELETE(req: Request) {
  const body = (await req.clone().json().catch(() => ({}))) as { id?: unknown };
  return handle(req, async ({ db, userId }) => {
    await removeParent(db, userId, body.id);
    return withLink(await parentOverview(db, userId));
  });
}
