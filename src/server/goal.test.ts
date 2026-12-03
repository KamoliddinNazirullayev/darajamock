import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { attempts, practiceLog } from "@/db/schema";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { myGoal, setGoal, weekOf } from "./goal";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const NOW = new Date("2026-12-03T06:00:00Z"); // payshanba, Toshkent

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function finished(userId: number, score: number, at: Date) {
  const { attemptId } = await startAttempt(db, userId, "v07", new Date(at.getTime() - 60_000));
  await submitAttempt(db, userId, attemptId, at);
  await db.update(attempts).set({ scaledScore: String(score) as never }).where(eq(attempts.id, attemptId));
}

describe("maqsadim", () => {
  it("hafta dushanbadan boshlanadi (Toshkent)", () => {
    expect(weekOf(NOW)).toMatchObject({ today: "2026-12-03", start: "2026-11-30", end: "2026-12-06" });
    expect(weekOf(new Date("2026-11-29T20:00:00Z")).start).toBe("2026-11-30"); // Toshkentda dushanba 01:00
  });

  it("maqsadsiz: bo'sh holat", async () => {
    const u = await upsertUser(db, { id: 1 });
    const g = await myGoal(db, u.id, NOW);
    expect([g.level, g.min, g.examDate, g.current, g.gap]).toEqual([null, null, null, null, null]);
    expect(g.week.plan.map((p) => p.id)).toEqual(["daily", "exam", "practice"]);
  });

  it("joriy daraja, farq, haftalik ball va reja bajarilishi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await finished(u.id, 30, new Date("2026-11-20T06:00:00Z"));
    await finished(u.id, 40, new Date("2026-11-25T06:00:00Z"));
    await finished(u.id, 44, new Date("2026-12-01T06:00:00Z")); // shu hafta
    await finished(u.id, 45, new Date("2026-12-02T06:00:00Z")); // shu hafta
    await db.insert(practiceLog).values({ userId: u.id, variantId: "v07", label: "1", topic: null, correct: true, at: NOW });

    const g = await setGoal(db, u.id, { level: "B", examDate: "2026-12-24" }, NOW);
    expect([g.level, g.min, g.examDate, g.daysLeft]).toEqual(["B", 55, "2026-12-24", 21]);
    expect(g.current).toBe(43); // (40+44+45)/3
    expect(g.gap).toBe(12);
    expect(g.perWeek).toBe(4); // 12 / 3 hafta
    const exam = g.week.plan.find((p) => p.id === "exam")!;
    expect([exam.done, exam.target]).toEqual([2, 2]); // farq > 10, ≤ 4 hafta → haftasiga 2
    expect(g.reached).toBe(false);

    const easy = await setGoal(db, u.id, { level: "C", examDate: null }, NOW);
    expect([easy.gap, easy.reached, easy.perWeek, easy.daysLeft]).toEqual([3, false, null, null]);
    await finished(u.id, 50, NOW);
    expect((await myGoal(db, u.id, NOW)).reached).toBe(true); // (44+45+50)/3 ≥ 46
  });

  it("noto'g'ri qiymatlar rad etiladi, o'tgan sana ko'rsatilmaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await expect(setGoal(db, u.id, { level: "S" }, NOW)).rejects.toMatchObject({ status: 400 });
    await expect(setGoal(db, u.id, { level: "A", examDate: "2026-12-01" }, NOW)).rejects.toMatchObject({ status: 400 });
    await expect(setGoal(db, u.id, { level: "A", examDate: "03.12.2026" }, NOW)).rejects.toMatchObject({ status: 400 });
    await setGoal(db, u.id, { level: "A", examDate: "2026-12-05" }, NOW);
    expect((await myGoal(db, u.id, new Date("2026-12-10T06:00:00Z"))).examDate).toBeNull();
  });
});
