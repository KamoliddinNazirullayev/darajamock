import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import type { Api } from "grammy";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { dailyTests, notebook, users } from "@/db/schema";
import { saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import {
  dailyOverview, notebookCheck, notebookOverview, notebookQuestions, reminderRecipients, saveDailyAnswer, setReminder,
  startDaily, streakOf, submitDaily, tashkentDay,
} from "./daily";
import { saveProfile } from "./me";
import { dailyJob } from "./cron";
import { setTelegramApi } from "./notify";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const KEY: Record<string, string> = Object.fromEntries(json.questions.filter((q: any) => q.correct).map((q: any) => [String(q.no), q.correct]));
const T0 = new Date("2026-12-01T06:00:00Z"); // 11:00 Toshkent
const day = (n: number, h = 0) => new Date(T0.getTime() + n * 86400_000 + h * 3600_000);

let db: Db;
let seq = 0;
const rand = () => ((seq = (seq * 9301 + 49297) % 233280) / 233280);
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
  seq = 1;
});

describe("xatolar daftari", () => {
  it("imtihondagi xatolar qo'shiladi, 2 marta ketma-ket to'g'ri — chiqadi, xato — qaytadan", async () => {
    const u = await upsertUser(db, { id: 1 });
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    await saveAnswer(db, u.id, attemptId, "1", KEY["1"], T0);
    await submitAttempt(db, u.id, attemptId, day(0, 1));
    await submitAttempt(db, u.id, attemptId, day(0, 2)); // qayta chaqirish ikki marta qo'shmaydi
    let nb = await notebookOverview(db, u.id);
    expect(nb.count).toBe(42); // 43 savoldan faqat 1-savol to'g'ri
    expect(nb.items.some((i) => i.label === "1")).toBe(false);
    expect(nb.items.every((i) => i.misses === 1)).toBe(true);
    expect(nb.topics.reduce((s, t) => s + t.count, 0)).toBe(42);

    const qs = await notebookQuestions(db, u.id, null, 5);
    expect(qs).toHaveLength(5);
    expect(JSON.stringify(qs)).not.toContain('"correct"');

    const W = (k: string) => ["A", "B", "C", "D"].find((x) => x !== k)!;
    let r = await notebookCheck(db, u.id, "v07", "2", { "2": KEY["2"] });
    expect(r).toMatchObject({ allCorrect: true, streak: 1, cleared: false, need: 1 });
    r = await notebookCheck(db, u.id, "v07", "2", { "2": W(KEY["2"]) });
    expect(r).toMatchObject({ allCorrect: false, streak: 0 });
    await notebookCheck(db, u.id, "v07", "2", { "2": KEY["2"] });
    r = await notebookCheck(db, u.id, "v07", "2", { "2": KEY["2"] });
    expect(r.cleared).toBe(true);
    nb = await notebookOverview(db, u.id);
    expect(nb.count).toBe(41);
    expect(nb.cleared).toBe(1);
    await expect(notebookCheck(db, u.id, "v07", "1", { "1": "A" })).rejects.toMatchObject({ status: 404 });
    await expect(notebookCheck(db, u.id, "v07", "3", {})).rejects.toMatchObject({ status: 400 });
  });
});

describe("kunlik mini-test va streak", () => {
  it("kuniga bitta, 10 ta yopiq savol, kalitsiz; muddatdan keyin javob qabul qilinmaydi; yakunda xatolar daftarga", async () => {
    const u = await upsertUser(db, { id: 2 });
    const s = await startDaily(db, u.id, T0, rand);
    expect(s.questions).toHaveLength(10);
    expect(s.secondsLeft).toBe(15 * 60);
    expect(s.questions.every((q) => !["open", "block_matching"].includes(q.type))).toBe(true);
    expect(JSON.stringify(s)).not.toMatch(/"correct"|"accepted"/);
    expect((await startDaily(db, u.id, day(0, 0.1), rand)).id).toBe(s.id); // davom ettiradi

    const q0 = s.questions[0];
    await saveDailyAnswer(db, u.id, 0, KEY[q0.label], day(0, 0.1));
    await saveDailyAnswer(db, u.id, 1, "b", day(0, 0.1));
    await expect(saveDailyAnswer(db, u.id, 1, "Z", day(0, 0.1))).rejects.toMatchObject({ status: 400 });
    await expect(saveDailyAnswer(db, u.id, 2, "A", day(0, 1))).rejects.toMatchObject({ status: 409 }); // 15 daqiqadan keyin

    const r = await submitDaily(db, u.id, day(0, 1));
    expect(r.total).toBe(10);
    expect(r.correct).toBeGreaterThanOrEqual(1);
    expect(r.items[0]).toMatchObject({ correct: true, expected: KEY[q0.label] });
    expect(r.streak).toMatchObject({ current: 1, best: 1, doneToday: true });
    expect((await notebookOverview(db, u.id)).count).toBe(10 - r.correct);
    await submitDaily(db, u.id, day(0, 2)); // takror — daftarga qayta qo'shmaydi
    expect((await db.select().from(notebook)).every((n) => n.misses === 1)).toBe(true);
    // ertangi test boshqa savollar (oxirgi 7 kun takrorlanmaydi)
    const s2 = await startDaily(db, u.id, day(1), rand);
    const k = (q: { variantId?: string; label: string }) => `${q.variantId}:${q.label}`;
    expect(s2.questions.some((q) => s.questions.map(k).includes(k(q)))).toBe(false);
  });

  it("streak: ketma-ket kunlar, uzilish, eng uzun seriya; Toshkent kuni chegarasi", async () => {
    const u = await upsertUser(db, { id: 3 });
    expect(tashkentDay(new Date("2026-12-01T18:59:00Z"))).toBe("2026-12-01");
    expect(tashkentDay(new Date("2026-12-01T19:01:00Z"))).toBe("2026-12-02");
    for (const n of [0, 1, 2, 4, 5]) { await startDaily(db, u.id, day(n), rand); await submitDaily(db, u.id, day(n, 0.2)); }
    expect(await streakOf(db, u.id, day(5, 1))).toMatchObject({ current: 2, best: 3, doneToday: true });
    expect(await streakOf(db, u.id, day(6, 1))).toMatchObject({ current: 2, doneToday: false }); // hali uzilmagan
    expect((await streakOf(db, u.id, day(7, 1))).current).toBe(0);
    const ov = await dailyOverview(db, u.id, day(5, 1));
    expect(ov.today).toMatchObject({ status: "submitted", total: 10 });
    expect(ov.last).toHaveLength(5);
  });

  it("eslatma: faqat ro'yxatdan o'tgan, faol, yoqilgan, bugun qilmaganlarga; bloklaganlarda o'chadi", async () => {
    const a = await upsertUser(db, { id: 10 });
    const b = await upsertUser(db, { id: 11 });
    const c = await upsertUser(db, { id: 12 });
    const prof = { fullName: "Ali Valiyev", region: "samarqand", grade: "11" };
    for (const x of [a, b, c]) await saveProfile(db, x.id, prof);
    for (const x of [a, b, c]) await startAttempt(db, x.id, "v07", day(-1));
    await startDaily(db, b.id, day(0), rand); // b bugun qildi
    await setReminder(db, c.id, false);
    const rec = await reminderRecipients(db, day(0, 1));
    expect(rec.map((r) => r.telegramId)).toEqual([10]);
    expect(rec[0].text).toContain("Ali");

    const sent: number[] = [];
    setTelegramApi({ sendMessage: async (id: number) => { if (id === 10) throw Object.assign(new Error("x"), { error_code: 403, description: "bot was blocked" }); sent.push(id); return {}; } } as unknown as Api);
    const res = await dailyJob(db, day(0, 1), { pauseMs: 0 });
    expect(res.reminded).toBe(0);
    const [ua] = await db.select().from(users).where(eq(users.id, a.id));
    expect(ua.dailyReminder).toBe(false);
    setTelegramApi(undefined);
    void dailyTests;
  });
});
