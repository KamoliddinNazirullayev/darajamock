import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { invites, users } from "@/db/schema";
import { adminIds, createInvite, normalizeCode } from "./access";
import { ApiError, upsertUser, type Db } from "./attempts";
import { botUsername } from "./botname";

/**
 * Guruhlarni ilovadan boshqarish (faqat admin): guruh = taklif kodi.
 * O'qituvchi bir martalik havola orqali biriktiriladi — Telegram ID so'rash shart emas.
 */
export const TEACHER_PREFIX = "t_";

export async function requireAdmin(db: Db, userId: number) {
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  if (!u || !adminIds().has(u.tg)) throw new ApiError(403, "Bu bo'lim faqat admin uchun");
  return u.tg;
}

export type GroupDto = {
  code: string; note: string | null; maxUses: number; usedCount: number; disabled: boolean; createdAt: string;
  teacher: { telegramId: number; name: string } | null;
  /** o'qituvchi havolasi kutilmoqda (hali hech kim ishlatmagan) */
  teacherToken: string | null;
};

export async function listGroups(db: Db): Promise<GroupDto[]> {
  const rows = await db
    .select({
      code: invites.code, note: invites.note, maxUses: invites.maxUses, usedCount: invites.usedCount, disabled: invites.disabled,
      createdAt: invites.createdAt, teacherId: invites.teacherId, teacherToken: invites.teacherToken,
      tFirst: users.firstName, tLast: users.lastName, tUser: users.username,
    })
    .from(invites)
    .leftJoin(users, eq(users.telegramId, invites.teacherId))
    .orderBy(invites.disabled, desc(invites.createdAt));
  return rows.map((r) => ({
    code: r.code, note: r.note, maxUses: r.maxUses, usedCount: r.usedCount, disabled: r.disabled, createdAt: r.createdAt.toISOString(),
    teacher: r.teacherId ? { telegramId: r.teacherId, name: [r.tFirst, r.tLast].filter(Boolean).join(" ") || (r.tUser ? `@${r.tUser}` : String(r.teacherId)) } : null,
    teacherToken: r.teacherToken,
  }));
}

const cleanNote = (v: unknown) => {
  if (v === undefined) return undefined;
  if (v !== null && typeof v !== "string") throw new ApiError(400, "Nomi noto'g'ri");
  const s = (v ?? "").trim().slice(0, 80);
  return s || null;
};
const cleanMax = (v: unknown) => {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw new ApiError(400, "Joylar soni 1 dan 1000 gacha bo'lishi kerak");
  return n;
};

export async function createGroup(db: Db, adminTg: number, input: { note?: unknown; maxUses?: unknown }) {
  const note = cleanNote(input.note);
  if (!note) throw new ApiError(400, "Guruh nomini yozing");
  const inv = await createInvite(db, { maxUses: cleanMax(input.maxUses) ?? 30, note, createdBy: adminTg });
  return inv.code;
}

function codeOf(raw: string) {
  const code = normalizeCode(raw);
  if (!code) throw new ApiError(404, "Guruh topilmadi");
  return code;
}

export async function updateGroup(db: Db, raw: string, input: { note?: unknown; maxUses?: unknown; disabled?: unknown }) {
  const code = codeOf(raw);
  const [g] = await db.select().from(invites).where(eq(invites.code, code));
  if (!g) throw new ApiError(404, "Guruh topilmadi");
  const set: Partial<typeof invites.$inferInsert> = {};
  const note = cleanNote(input.note);
  if (note !== undefined) { if (!note) throw new ApiError(400, "Guruh nomini yozing"); set.note = note; }
  const maxUses = cleanMax(input.maxUses);
  if (maxUses !== undefined) {
    if (maxUses < g.usedCount) throw new ApiError(400, "Joylar soni a'zolar sonidan kam bo'lishi mumkin emas");
    set.maxUses = maxUses;
  }
  if (input.disabled !== undefined) set.disabled = !!input.disabled;
  if (Object.keys(set).length) await db.update(invites).set(set).where(eq(invites.code, code));
}

/** Yangi o'qituvchi havolasi (eskisi bekor bo'ladi). Joriy o'qituvchi havola ishlatilganda almashadi. */
export async function newTeacherToken(db: Db, raw: string) {
  const code = codeOf(raw);
  const token = randomBytes(12).toString("base64url");
  const rows = await db.update(invites).set({ teacherToken: token }).where(eq(invites.code, code)).returning({ code: invites.code });
  if (!rows.length) throw new ApiError(404, "Guruh topilmadi");
  return token;
}

export async function removeTeacher(db: Db, raw: string) {
  const code = codeOf(raw);
  await db.update(invites).set({ teacherId: null, teacherToken: null }).where(eq(invites.code, code));
}

export type ClaimResult = { status: "ok"; note: string | null } | { status: "invalid" };

/**
 * Bot: /start t_TOKEN — o'qituvchi guruhga biriktiriladi, havola bekor bo'ladi.
 * O'qituvchi guruh a'zosi bo'lmaydi (joy egallamaydi), lekin ilovaga kirish ochiladi.
 */
export async function claimTeacher(db: Db, tg: { id: number; username?: string; first_name?: string; last_name?: string }, payload: string, now = new Date()): Promise<ClaimResult> {
  const token = payload.startsWith(TEACHER_PREFIX) ? payload.slice(TEACHER_PREFIX.length) : "";
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(token)) return { status: "invalid" };
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(invites)
      .set({ teacherId: tg.id, teacherToken: null })
      .where(and(eq(invites.teacherToken, token), eq(invites.disabled, false)))
      .returning({ note: invites.note });
    if (!rows.length) return { status: "invalid" } as const;
    const user = await upsertUser(tx as unknown as Db, tg);
    if (!user.accessGrantedAt) await tx.update(users).set({ accessGrantedAt: now }).where(eq(users.id, user.id));
    return { status: "ok", note: rows[0].note } as const;
  });
}

export const teacherLink = (bot: string | null, token: string) => (bot ? `https://t.me/${bot}?start=${TEACHER_PREFIX}${token}` : null);
export const studentLink = (bot: string | null, code: string) => (bot ? `https://t.me/${bot}?start=${code}` : null);

/** Guruhlar ro'yxati havolalar bilan (faqat admin). */
export async function groupsPayload(db: Db) {
  const bot = await botUsername();
  const groups = await listGroups(db);
  return {
    groups: groups.map(({ teacherToken, ...g }) => ({
      ...g,
      link: studentLink(bot, g.code),
      teacherLink: teacherToken ? teacherLink(bot, teacherToken) : null,
    })),
  };
}
