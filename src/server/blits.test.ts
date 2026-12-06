import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { events, practiceLog } from "@/db/schema";
import { startAttempt, upsertUser, type Db } from "./attempts";
import { blitsOverview, blitsResult, BLITS_MINUTES, PRACTICE_SEC_PER_Q, saveBlitsAnswer, startBlits, startTimedPractice, submitBlits } from "./blits";
import { notebookOverview } from "./daily";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const KEY: Record<string, string> = Object.fromEntries(json.questions.filter((q: any) => q.correct).map((q: any) => [String(q.no), q.correct]));
const T0 = new Date("2026-12-01T06:00:00Z");
const at = (min: number) => new Date(T0.getTime() + min * 60_000);
const W = (k: string) => ["A", "B", "C", "D"].find((x) => x !== k)!;

let db: Db;
let seq = 1;
const rand = () => ((seq = (seq * 9301 + 49297) % 233280) / 233280);
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  seq = 1;
});

describe("blits diagnostikasi", () => {
  it("10 savol, mavzular aralash, kalitsiz; qayta ochilsa o'sha test", async () => {
    const u = await upsertUser(db, { id: 1 });
    const s = await startBlits(db, u.id, T0, rand);
    expect(s.questions).toHaveLength(10);
    expect(s.secondsLeft).toBe(BLITS_MINUTES * 60);
    const topics = new Set(s.questions.map((q) => (q.payload as any).topic));
    expect(topics.size).toBeGreaterThanOrEqual(6);
    const raw = JSON.stringify(s);
    expect(raw).not.toContain('"correct"');
    expect(raw).not.toContain('"accepted"');
    expect((await startBlits(db, u.id, at(2), rand)).id).toBe(s.id);
    expect(await blitsOverview(db, u.id, at(2))).toMatchObject({ inProgress: true, last: null });
  });

  it("yakunlash: natija, taxminiy daraja, zaif mavzular, xatolar daftarga; qayta chaqirish xavfsiz", async () => {
    const u = await upsertUser(db, { id: 1 });
    const s = await startBlits(db, u.id, T0, rand);
    for (const [i, q] of s.questions.entries()) await saveBlitsAnswer(db, u.id, s.id, q.index, i < 6 ? KEY[q.label] : W(KEY[q.label]), at(1));
    const r = await submitBlits(db, u.id, s.id, at(3));
    expect(r.correct).toBe(6);
    expect(r.total).toBe(10);
    expect(r.scaled).toBe(45);
    expect(r.weak.length).toBeGreaterThan(0);
    expect(r.weak.length).toBeLessThanOrEqual(3);
    expect(r.items.filter((i) => !i.correct).every((i) => i.expected)).toBe(true);
    await submitBlits(db, u.id, s.id, at(4));
    expect((await notebookOverview(db, u.id)).items.every((i) => i.misses === 1)).toBe(true);
    expect((await notebookOverview(db, u.id)).count).toBe(4);
    expect((await db.select().from(events)).map((e) => e.name)).toEqual(["blits_done"]);
    const o = await blitsOverview(db, u.id, at(5));
    expect(o).toMatchObject({ inProgress: false, count: 1, last: { correct: 6, total: 10 } });
    expect(JSON.stringify(o)).not.toContain('"expected"');
    await expect(saveBlitsAnswer(db, u.id, s.id, 0, "A", at(5))).rejects.toMatchObject({ status: 409 });
  });

  it("vaqt serverda: muddatdan keyin javob qabul qilinmaydi, yangi start eskisini yakunlaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    const s = await startBlits(db, u.id, T0, rand);
    await expect(saveBlitsAnswer(db, u.id, s.id, 0, "A", at(BLITS_MINUTES + 1))).rejects.toMatchObject({ status: 409 });
    const s2 = await startBlits(db, u.id, at(BLITS_MINUTES + 2), rand);
    expect(s2.id).not.toBe(s.id);
    expect((await blitsResult(db, u.id, s.id, at(20))).correct).toBe(0);
  });

  it("begona foydalanuvchi ko'rolmaydi; yechilayotgan variant kaliti yashirin (qoida 1)", async () => {
    const u = await upsertUser(db, { id: 1 });
    const other = await upsertUser(db, { id: 2 });
    const s = await startBlits(db, u.id, T0, rand);
    await submitBlits(db, u.id, s.id, at(1));
    await expect(blitsResult(db, other.id, s.id, at(2))).rejects.toMatchObject({ status: 404 });
    await startAttempt(db, u.id, "v07", at(2));
    const r = await blitsResult(db, u.id, s.id, at(3));
    expect(r.items.every((i) => i.expected === null && i.explanation === null)).toBe(true);
    // faqat v07 bor va u hozir yechilmoqda — yangi diagnostika uchun savol yo'q
    await expect(startBlits(db, u.id, at(4), rand)).rejects.toMatchObject({ status: 404 });
  });
});

describe("vaqtli mashq", () => {
  it("tanlangan mavzular, N savol, 1,5 daqiqa/savol; natija jurnalga, xatolar daftarga; blits bilan aralashmaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    const topic = (json.questions.find((q: any) => q.correct && q.topic)?.topic) as string;
    const s = await startTimedPractice(db, u.id, [topic], 10, T0, rand);
    expect(s.kind).toBe("practice");
    expect(s.questions.length).toBeGreaterThan(0);
    expect(s.questions.every((q) => (q.payload as any).topic === topic)).toBe(true);
    expect(s.secondsLeft).toBe(s.questions.length * PRACTICE_SEC_PER_Q);
    expect(JSON.stringify(s)).not.toContain('"correct"');
    // blits alohida seans
    const b = await startBlits(db, u.id, at(1), rand);
    expect(b.id).not.toBe(s.id);
    expect((await blitsOverview(db, u.id, at(1))).inProgress).toBe(true);
    await saveBlitsAnswer(db, u.id, s.id, 0, W(KEY[s.questions[0].label]), at(2));
    const r = await submitBlits(db, u.id, s.id, at(3));
    expect(r.kind).toBe("practice");
    expect(r.correct).toBe(0);
    expect((await db.select().from(practiceLog)).length).toBe(1); // faqat javob berilgani
    expect((await notebookOverview(db, u.id)).count).toBe(s.questions.length);
    expect((await db.select().from(events)).length).toBe(0); // blits_done emas
    await expect(startTimedPractice(db, u.id, [topic], 15, at(4), rand)).rejects.toMatchObject({ status: 400 });
    const all = await startTimedPractice(db, u.id, [], 20, at(5), rand);
    expect(all.questions).toHaveLength(20);
  });
});
