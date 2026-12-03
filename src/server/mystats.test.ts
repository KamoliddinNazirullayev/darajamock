import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { myStats } from "./mystats";
import { logPractice } from "./teacher";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function exam(userId: number, correct: number, when: Date, submit = true) {
  const { attemptId } = await startAttempt(db, userId, "v07", when);
  for (let i = 0; i < correct; i++) await saveAnswer(db, userId, attemptId, String(i + 1), json.questions[i].correct, when);
  if (submit) await submitAttempt(db, userId, attemptId, new Date(when.getTime() + 60_000));
}

describe("shaxsiy statistika", () => {
  it("bo'sh foydalanuvchi", async () => {
    const u = await upsertUser(db, { id: 1 });
    const s = await myStats(db, u.id, T0);
    expect(s.exams).toBe(0);
    expect([s.best, s.avg, s.first, s.last]).toEqual([null, null, null, null]);
    expect(s.parts.map((p) => p.total)).toEqual([0, 0, 0]);
    expect(s.topics).toEqual([]);
    expect(s.daily.days).toBe(0);
    expect(s.cards.total).toBeGreaterThan(0);
  });

  it("ikki imtihon: bo'limlar, mavzular, o'sish; davom etayotgani hisobga olinmaydi; kalit yo'q", async () => {
    const u = await upsertUser(db, { id: 1 });
    await exam(u.id, 0, T0);
    await exam(u.id, 20, new Date(T0.getTime() + 86400_000));
    for (let i = 0; i < 4; i++) await logPractice(db, u.id, "v07", String(i + 1), null, i < 3, T0);
    const s = await myStats(db, u.id, new Date(T0.getTime() + 2 * 86400_000));
    expect(s.exams).toBe(2);
    expect(s.trend).toHaveLength(2);
    expect(s.trend[0].variant).toBe("1-variant");
    expect(s.last!).toBeGreaterThan(s.first!);
    expect(s.best).toBe(s.last);

    const test = s.parts.find((p) => p.id === "test")!;
    expect(test.total).toBe(64); // 32 × 2
    expect(test.correct).toBe(20);
    expect(s.parts.reduce((a, p) => a + p.total, 0)).toBe(110); // 55 birlik × 2
    expect(s.unansweredPct).toBeGreaterThan(50);

    const pcts = s.topics.map((t) => t.percent);
    expect(pcts).toEqual([...pcts].sort((a, b) => a - b)); // zaifidan boshlab
    expect(s.topics.reduce((a, t) => a + t.total, 0)).toBe(110);
    expect(s.practice).toEqual({ count: 4, percent: 75 });

    // yakunlanmagan urinish statistikaga kirmaydi
    await exam(u.id, 5, new Date(T0.getTime() + 2 * 86400_000), false);
    expect((await myStats(db, u.id, new Date(T0.getTime() + 2 * 86400_000 + 1000))).exams).toBe(2);

    const raw = JSON.stringify(s);
    for (const k of ["answerKey", "accepted", "key_note", "\"correct\":\"", "years"]) expect(raw).not.toContain(k);
  });

  it("boshqa foydalanuvchi ma'lumoti aralashmaydi", async () => {
    const a = await upsertUser(db, { id: 1 });
    const b = await upsertUser(db, { id: 2 });
    await exam(a.id, 10, T0);
    expect((await myStats(db, b.id, T0)).exams).toBe(0);
  });
});
