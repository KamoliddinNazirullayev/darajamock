import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { feedbackSummary, getFeedback, saveFeedback } from "./feedback";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z");
const later = (min: number) => new Date(T0.getTime() + min * 60_000);

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

async function done(tgId: number) {
  const u = await upsertUser(db, { id: tgId, first_name: `U${tgId}` });
  const { attemptId } = await startAttempt(db, u.id, "v07", T0);
  await submitAttempt(db, u.id, attemptId, later(30));
  return { u, attemptId };
}

describe("imtihondan keyingi fikr", () => {
  it("saqlanadi, yangilanadi; admin xabari faqat birinchi marta va past baho/izohda", async () => {
    const { u, attemptId } = await done(1);
    expect(await getFeedback(db, u.id, attemptId)).toBeNull();

    const a = await saveFeedback(db, u.id, attemptId, { rating: 2, tags: ["time", "hard", "time", "xx"], comment: "  Vaqt kam  " }, later(31));
    expect(a.feedback).toEqual({ rating: 2, tags: ["time", "hard"], comment: "Vaqt kam" });
    expect(a.alert).toContain("★★☆☆☆");
    expect(a.alert).toContain("1-variant (v07) · U1");
    expect(a.alert).toContain("«Vaqt kam»");

    const b = await saveFeedback(db, u.id, attemptId, { rating: 4, tags: [] }, later(32));
    expect(b.alert).toBeNull(); // qayta — xabar yo'q
    expect(await getFeedback(db, u.id, attemptId)).toEqual({ rating: 4, tags: [], comment: null });

    const other = await done(2);
    expect((await saveFeedback(db, other.u.id, other.attemptId, { rating: 5, tags: ["real"] }, later(33))).alert).toBeNull();
  });

  it("noto'g'ri baho, begona yoki tugamagan urinish rad etiladi", async () => {
    const { u, attemptId } = await done(1);
    await expect(saveFeedback(db, u.id, attemptId, { rating: 0 })).rejects.toMatchObject({ status: 400 });
    await expect(saveFeedback(db, u.id, attemptId, { rating: 3.5 })).rejects.toMatchObject({ status: 400 });
    const stranger = await upsertUser(db, { id: 9 });
    await expect(saveFeedback(db, stranger.id, attemptId, { rating: 5 })).rejects.toMatchObject({ status: 404 });
    await expect(getFeedback(db, stranger.id, attemptId)).rejects.toMatchObject({ status: 404 });
    const running = await startAttempt(db, stranger.id, "v07", T0);
    await expect(saveFeedback(db, stranger.id, running.attemptId, { rating: 5 })).rejects.toMatchObject({ status: 400 });
  });

  it("/feedback xulosasi", async () => {
    expect((await feedbackSummary(db, 30, later(60))).text).toContain("fikri yo'q");
    const x = await done(1);
    const y = await done(2);
    await saveFeedback(db, x.u.id, x.attemptId, { rating: 5, tags: ["real"] }, later(31));
    await saveFeedback(db, y.u.id, y.attemptId, { rating: 2, tags: ["time", "real"], comment: "Oxirgi savollarga ulgurmadim" }, later(32));
    const s = await feedbackSummary(db, 30, later(60));
    expect([s.count, s.avg]).toEqual([2, 3.5]);
    expect(s.text).toContain("5★ 1 · 4★ 0 · 3★ 0 · 2★ 1 · 1★ 0");
    expect(s.text).toContain("• Haqiqiy imtihonga o'xshaydi — 2");
    expect(s.text).toContain("1-variant (v07): 3.5★ · 2 ta");
    expect(s.text).toContain("«Oxirgi savollarga ulgurmadim»");
    expect((await feedbackSummary(db, 30, new Date(T0.getTime() + 40 * 86400_000))).count).toBe(0);
  });
});
