import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { dailyTests } from "@/db/schema";
import { getResult, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { activeVariants, assertNotActive } from "./guard";
import { checkPractice, practiceSet } from "./practice";
import { addMistake, notebookCheck, notebookQuestions, pickDailyItems, startDaily, submitDaily, tashkentDay } from "./daily";

/** Qoida 1: o'quvchi hozir yechayotgan variant kaliti hech qaysi yo'l bilan chiqmaydi. */
const load = (v: string) => JSON.parse(readFileSync(path.join(__dirname, `../../data/exams/${v}.json`), "utf-8"));
const v07 = load("v07");
const T0 = new Date("2026-12-01T06:00:00Z");
const DURING = new Date(T0.getTime() + 10 * 60_000);
const AFTER = new Date(T0.getTime() + 4 * 3600_000); // vaqt tugagan

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(v07));
  await importExam(db, prepareExam(load("v08")));
});

async function userTakingV07() {
  const u = await upsertUser(db, { id: 1 });
  const { attemptId } = await startAttempt(db, u.id, "v07", T0);
  return { u, attemptId };
}

describe("imtihon davomida kalit yopiq", () => {
  it("faqat vaqti tugamagan urinish hisobga olinadi", async () => {
    const { u } = await userTakingV07();
    expect([...(await activeVariants(db, u.id, DURING))]).toEqual(["v07"]);
    expect((await activeVariants(db, u.id, AFTER)).size).toBe(0);
    await expect(assertNotActive(db, u.id, "v07", DURING)).rejects.toMatchObject({ status: 403 });
    await expect(assertNotActive(db, u.id, "v08", DURING)).resolves.toBeUndefined();
  });

  it("mashq: variant ro'yxatdan chiqadi, to'g'ridan-to'g'ri so'rov va tekshiruv 403", async () => {
    const { u } = await userTakingV07();
    const who = { userId: u.id, now: DURING };
    const all = await practiceSet(db, null, "jahon_orta", who);
    expect(all.hidden).toBe(1);
    expect(all.questions.length).toBeGreaterThan(0);
    expect(all.questions.every((q) => q.variantId === "v08")).toBe(true);
    await expect(practiceSet(db, "v07", "jahon_orta", who)).rejects.toMatchObject({ status: 403 });
    await expect(checkPractice(db, "v07", "1", { "1": "A" }, who)).rejects.toMatchObject({ status: 403 });
    await expect(checkPractice(db, "v08", "1", { "1": "A" }, who)).resolves.toBeTruthy();
    // boshqa foydalanuvchi uchun ochiq
    const other = await upsertUser(db, { id: 2 });
    await expect(checkPractice(db, "v07", "1", { "1": "A" }, { userId: other.id, now: DURING })).resolves.toBeTruthy();
  });

  it("xatolar daftari: savol berilmaydi va tekshirilmaydi", async () => {
    const { u } = await userTakingV07();
    await addMistake(db, u.id, "v07", "1", null, T0);
    await addMistake(db, u.id, "v08", "1", null, T0);
    const qs = await notebookQuestions(db, u.id, null, 20, DURING);
    expect(qs.map((q) => q.variantId)).toEqual(["v08"]);
    await expect(notebookCheck(db, u.id, "v07", "1", { "1": "A" }, DURING)).rejects.toMatchObject({ status: 403 });
    expect((await notebookQuestions(db, u.id, null, 20, AFTER)).length).toBe(2);
  });

  it("kunlik test: yangi testga variant kirmaydi; yakunlangan test tahlilida kalit yashirin", async () => {
    const { u } = await userTakingV07();
    const items = await pickDailyItems(db, u.id, tashkentDay(DURING), Math.random, DURING);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((i) => i.variantId === "v08")).toBe(true);

    // test imtihondan oldin boshlangan va v07 savoli tushgan
    const u2 = await upsertUser(db, { id: 3 });
    await startDaily(db, u2.id, T0);
    await db.update(dailyTests).set({ items: [{ variantId: "v07", label: "1" }, { variantId: "v08", label: "1" }], total: 2 }).where(eq(dailyTests.userId, u2.id));
    await startAttempt(db, u2.id, "v07", new Date(T0.getTime() + 60_000));
    const res = await submitDaily(db, u2.id, DURING);
    const a = res.items.find((i) => i.variantId === "v07")!;
    const b = res.items.find((i) => i.variantId === "v08")!;
    expect([a.expected, a.explanation]).toEqual([null, null]);
    expect(b.expected).not.toBeNull();
    const again = await startDaily(db, u2.id, DURING);
    expect("result" in again && again.result.items.find((i) => i.variantId === "v07")!.expected).toBeNull();
  });

  it("qayta topshirish: eski natija variant ID orqali yopiladi", async () => {
    const u = await upsertUser(db, { id: 1 });
    const first = await startAttempt(db, u.id, "v07", T0);
    await submitAttempt(db, u.id, first.attemptId, new Date(T0.getTime() + 60_000));
    await startAttempt(db, u.id, "v07", new Date(T0.getTime() + 120_000));
    const r = await getResult(db, u.id, first.attemptId, DURING);
    expect(r.variantId).toBe("v07");
    // route aynan shu tekshiruvni qiladi
    await expect(assertNotActive(db, u.id, r.variantId, DURING)).rejects.toMatchObject({ status: 403 });
  });
});
