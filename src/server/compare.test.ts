import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { getResult, saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const key = (i: number) => json.questions[i].correct as string;
const wrong = (i: number) => ["A", "B", "C", "D"].find((x) => x !== key(i))!;
const T0 = new Date("2026-12-01T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function take(userId: number, given: Record<string, string>, at: Date) {
  const { attemptId } = await startAttempt(db, userId, "v07", at);
  for (const [k, v] of Object.entries(given)) await saveAnswer(db, userId, attemptId, k, v, at);
  await submitAttempt(db, userId, attemptId, new Date(at.getTime() + 60_000));
  return attemptId;
}

describe("qayta topshirish: oldingi urinish bilan solishtirish", () => {
  it("birinchi urinishda solishtirish yo'q; ikkinchisida ball farqi, tuzatilgan va yangi xatolar", async () => {
    const u = await upsertUser(db, { id: 1 });
    const other = await upsertUser(db, { id: 2 });
    const first = await take(u.id, { "1": wrong(0), "2": key(1), "3": wrong(2) }, T0);
    await take(other.id, { "1": key(0), "2": key(1), "3": key(2) }, T0); // boshqa o'quvchi aralashmaydi
    expect((await getResult(db, u.id, first)).compare).toBeNull();

    const second = await take(u.id, { "1": key(0), "2": wrong(1), "3": key(2) }, new Date(T0.getTime() + 86400_000));
    const r = await getResult(db, u.id, second);
    const prev = await getResult(db, u.id, first);
    expect(r.compare).not.toBeNull();
    const c = r.compare!;
    expect(c.attemptNo).toBe(2);
    expect(c.prevAttemptId).toBe(first);
    expect(c.prevScore).toBe(prev.scaledScore);
    expect(c.delta).toBeCloseTo(r.scaledScore - prev.scaledScore, 1);
    expect(c.fixed.sort()).toEqual(["1", "3"]);
    expect(c.lost).toEqual(["2"]);
    expect(c.topics.every((t) => t.before !== t.after)).toBe(true);
    // kalit chiqmaydi: compare faqat birlik kalitlari va foizlar
    expect(JSON.stringify(c)).not.toMatch(/"(correct|accepted|answerKey)"/);

    // uchinchi urinish ikkinchisi bilan solishtiriladi; birinchi urinish natijasi o'zgarmaydi
    const third = await take(u.id, { "1": key(0), "2": key(1), "3": key(2) }, new Date(T0.getTime() + 2 * 86400_000));
    const r3 = (await getResult(db, u.id, third)).compare!;
    expect(r3.attemptNo).toBe(3);
    expect(r3.prevAttemptId).toBe(second);
    expect(r3.fixed).toEqual(["2"]);
    expect((await getResult(db, u.id, first)).compare).toBeNull();
  });
});
