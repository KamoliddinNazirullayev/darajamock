import { afterEach, beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { invites, users } from "@/db/schema";
import { upsertUser, type Db } from "./attempts";
import { hasAccess, redeemInvite } from "./access";
import { claimTeacher, createGroup, groupsPayload, listGroups, newTeacherToken, removeTeacher, requireAdmin, updateGroup } from "./groups";
import { myGroups } from "./teacher";

let db: Db;
const ADMIN = { id: 900, first_name: "Admin" };
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  process.env.ADMIN_TELEGRAM_IDS = String(ADMIN.id);
  process.env.BOT_USERNAME = "testbot";
});
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; });

describe("guruhlar (admin)", () => {
  it("faqat admin: boshqa foydalanuvchi 403", async () => {
    const admin = await upsertUser(db, ADMIN);
    const other = await upsertUser(db, { id: 1, first_name: "Ali" });
    await expect(requireAdmin(db, admin.id)).resolves.toBe(ADMIN.id);
    await expect(requireAdmin(db, other.id)).rejects.toMatchObject({ status: 403 });
  });

  it("yaratish, havola, nom/joylarni o'zgartirish, o'chirish", async () => {
    await expect(createGroup(db, ADMIN.id, { note: "  ", maxUses: 5 })).rejects.toMatchObject({ status: 400 });
    const code = await createGroup(db, ADMIN.id, { note: "11-A", maxUses: 2 });
    const p = await groupsPayload(db);
    expect(p.groups[0]).toMatchObject({ code, note: "11-A", maxUses: 2, usedCount: 0, link: `https://t.me/testbot?start=${code}`, teacherLink: null });
    expect(p.groups[0]).not.toHaveProperty("teacherToken");

    expect(await redeemInvite(db, { id: 1 }, code)).toBe("granted");
    await expect(updateGroup(db, code, { maxUses: 0 })).rejects.toMatchObject({ status: 400 });
    await updateGroup(db, code, { note: "11-B", maxUses: 1 });
    await expect(updateGroup(db, code, { maxUses: 0 })).rejects.toMatchObject({ status: 400 });
    expect((await listGroups(db))[0]).toMatchObject({ note: "11-B", maxUses: 1, usedCount: 1 });

    await updateGroup(db, code, { maxUses: 5, disabled: true });
    expect(await redeemInvite(db, { id: 2 }, code)).toBe("invalid");
    expect(await hasAccess(db, { id: 1 }, {})).toBe(true); // mavjud a'zo qoladi
  });

  it("o'qituvchi havolasi: bir martalik, kirish ochadi, joy egallamaydi, almashtiriladi", async () => {
    const code = await createGroup(db, ADMIN.id, { note: "11-A", maxUses: 1 });
    expect(await claimTeacher(db, { id: 50 }, "t_yo'q")).toEqual({ status: "invalid" });
    const token = await newTeacherToken(db, code);
    expect((await groupsPayload(db)).groups[0].teacherLink).toBe(`https://t.me/testbot?start=t_${token}`);

    expect(await claimTeacher(db, { id: 50, first_name: "Olim", last_name: "Karimov" }, `t_${token}`)).toEqual({ status: "ok", note: "11-A" });
    expect(await claimTeacher(db, { id: 51 }, `t_${token}`)).toEqual({ status: "invalid" }); // ishlatilgan
    expect(await hasAccess(db, { id: 50 }, {})).toBe(true);
    const [t] = await db.select().from(users).where(eq(users.telegramId, 50));
    expect(t.inviteCode).toBeNull();
    const g = (await listGroups(db))[0];
    expect(g).toMatchObject({ usedCount: 0, teacher: { telegramId: 50, name: "Olim Karimov" }, teacherToken: null });
    expect((await myGroups(db, t.id)).groups.map((x) => x.code)).toEqual([code]);

    // boshqa o'qituvchiga almashtirish
    const t2 = await newTeacherToken(db, code);
    expect(await claimTeacher(db, { id: 60 }, `t_${t2}`)).toMatchObject({ status: "ok" });
    expect((await listGroups(db))[0].teacher?.telegramId).toBe(60);

    await removeTeacher(db, code);
    const [row] = await db.select().from(invites).where(eq(invites.code, code));
    expect(row.teacherId).toBeNull();

    // o'chirilgan guruh havolasi ishlamaydi
    const t3 = await newTeacherToken(db, code);
    await updateGroup(db, code, { disabled: true });
    expect(await claimTeacher(db, { id: 70 }, `t_${t3}`)).toEqual({ status: "invalid" });
  });
});
