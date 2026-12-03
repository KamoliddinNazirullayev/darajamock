import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { badges, badgeStats, markBadgesSeen, BADGES } from "./badges";
import { logPractice } from "./teacher";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function exam(userId: number, correct: number, when: Date) {
  const { attemptId } = await startAttempt(db, userId, "v07", when);
  for (let i = 0; i < correct; i++) await saveAnswer(db, userId, attemptId, String(i + 1), json.questions[i].correct, when);
  await submitAttempt(db, userId, attemptId, new Date(when.getTime() + 60_000));
}

describe("yutuqlar", () => {
  it("yangi foydalanuvchi: hammasi yopiq, taraqqiyot 0", async () => {
    const u = await upsertUser(db, { id: 1 });
    const r = await badges(db, u.id, T0);
    expect(r.earned).toBe(0);
    expect(r.total).toBe(BADGES.length);
    expect(r.fresh).toEqual([]);
    expect(r.badges.find((b) => b.id === "all_variants")!.goal).toBe(1);
  });

  it("imtihon, qayta topshirish va mashq: yutuq bir marta beriladi, yangi → ko'rildi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await exam(u.id, 0, T0);
    let r = await badges(db, u.id, T0);
    expect(r.fresh.sort()).toEqual(["all_variants", "first_exam"]);
    await markBadgesSeen(db, u.id, T0);
    expect((await badges(db, u.id, T0)).fresh).toEqual([]);

    await exam(u.id, 25, new Date(T0.getTime() + 86400_000)); // o'sish
    const s = await badgeStats(db, u.id);
    expect(s.exams).toBe(2);
    expect(s.gain).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < 50; i++) await logPractice(db, u.id, "v07", String((i % 32) + 1), null, i % 2 === 0, T0);
    r = await badges(db, u.id, T0);
    expect(r.fresh.sort()).toEqual(["improver", "practice_50"]);
    const first = r.badges.find((b) => b.id === "first_exam")!;
    expect(first.earned).toBe(true);
    expect(first.earnedAt).not.toBeNull();
    const ex5 = r.badges.find((b) => b.id === "exams_5")!;
    expect([ex5.earned, ex5.progress, ex5.goal]).toEqual([false, 2, 5]);
    // takroriy chaqiruv yangi yozuv qo'shmaydi
    expect((await badges(db, u.id, T0)).earned).toBe(r.earned);
  });
});
