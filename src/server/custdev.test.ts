import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { botChats, invites, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { startBlits } from "./blits";
import { cjmPeople, custdevPeople, custdevXlsx } from "./custdev";
import { award } from "./tilla";
import { CJM, QUESTIONS, segmentOf } from "@/lib/custdev";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const NOW = new Date("2026-12-03T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function exam(userId: number, at: Date) {
  const { attemptId } = await startAttempt(db, userId, "v07", at);
  await submitAttempt(db, userId, attemptId, new Date(at.getTime() + 60_000));
}

describe("custdev", () => {
  it("segment qoidalari", () => {
    expect(segmentOf({ teacher: true, exams: 5, mocks: 0, tried: true, days: 9 })).toBe("teacher");
    expect(segmentOf({ teacher: false, exams: 2, mocks: 0, tried: true, days: 1 })).toBe("active");
    expect(segmentOf({ teacher: false, exams: 0, mocks: 0, tried: true, days: 3 })).toBe("active");
    expect(segmentOf({ teacher: false, exams: 1, mocks: 0, tried: true, days: 1 })).toBe("once");
    expect(segmentOf({ teacher: false, exams: 0, mocks: 0, tried: false, days: 1 })).toBe("start");
  });

  it("foydalanuvchilarni segmentlaydi, faqat botdagilarni qo'shadi, adminni chiqaradi", async () => {
    process.env.ADMIN_TELEGRAM_IDS = "999";
    const active = await upsertUser(db, { id: 1, username: "faol" });
    const once = await upsertUser(db, { id: 2 });
    await upsertUser(db, { id: 3 });
    const teacher = await upsertUser(db, { id: 4 });
    await upsertUser(db, { id: 999 });
    await exam(active.id, NOW);
    await exam(active.id, new Date(NOW.getTime() + 86400_000));
    await startBlits(db, once.id, NOW);
    await db.insert(invites).values({ code: "G1", maxUses: 10, teacherId: 4 });
    await db.update(users).set({ grade: "11" }).where(eq(users.id, teacher.id));
    await db.insert(botChats).values({ telegramId: 5, firstName: "Bot", username: "faqatbot" });

    const ppl = await custdevPeople(db);
    const seg = Object.fromEntries(ppl.map((p) => [p.telegramId, p.segment]));
    expect(seg).toEqual({ 1: "active", 2: "once", 3: "start", 4: "teacher", 5: "start" });
    expect(ppl.find((p) => p.telegramId === 5)?.inApp).toBe(false);
    expect(ppl.find((p) => p.telegramId === 1)?.exams).toBe(2);

    const x = await custdevXlsx(db, NOW);
    expect(x.total).toBe(5);
    expect(x.counts).toEqual({ active: 1, once: 1, start: 2, teacher: 1 });
    expect(x.buffer.length).toBeGreaterThan(1000);
    delete process.env.ADMIN_TELEGRAM_IDS;
  });

  it("tangalar: jami, 7 kunlik va CJM ro'yxati tartibi", async () => {
    const day = (n: number) => new Date(NOW.getTime() - n * 86400_000);
    const rich = await upsertUser(db, { id: 1, username: "boy" });
    const now = await upsertUser(db, { id: 2, username: "hozir" });
    const noName = await upsertUser(db, { id: 3 });
    const one = await upsertUser(db, { id: 4, username: "bir_kun" });
    await award(db, rich.id, "exam", "a", 500, day(20)); await award(db, rich.id, "exam", "b", 30, day(15));
    await award(db, now.id, "exam", "a", 30, day(1)); await award(db, now.id, "practice", "x", 7, day(2)); await award(db, now.id, "mock", "1", 2, NOW);
    await award(db, noName.id, "exam", "a", 900, NOW); await award(db, noName.id, "exam", "b", 30, day(1));
    await award(db, one.id, "exam", "a", 30, NOW);

    const ppl = await custdevPeople(db, NOW);
    expect(ppl.find((p) => p.telegramId === 2)).toMatchObject({ tilla: 30, kumush: 7, olmos: 2, tilla7: 30, coinDays: 3 });
    expect(ppl.find((p) => p.telegramId === 1)).toMatchObject({ tilla: 530, tilla7: 0 });
    expect(cjmPeople(ppl).map((p) => p.telegramId)).toEqual([2, 1, 3]); // shu hafta yig'gan → username → username'siz; bir kunlik kirmaydi
  });

  it("CJM: 8 bosqich, savollar takrorlanmaydi, har birida izoh", () => {
    const qs = CJM.flatMap((s) => s.questions);
    expect(CJM).toHaveLength(8);
    expect(new Set(qs.map((x) => x.q)).size).toBe(qs.length);
    expect(qs.every((x) => x.more && x.why)).toBe(true);
  });

  it("har segmentda 5 yo'nalish bo'yicha savollar bor", () => {
    for (const qs of Object.values(QUESTIONS))
      for (const d of ["Auditoriya", "Muammo", "Hozirgi yechim", "Mahsulot tajribasi", "Talab"]) expect(qs.some((x) => x.dir === d)).toBe(true);
  });
});
