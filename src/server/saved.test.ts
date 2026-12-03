import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { saveQuestion, savedCheck, savedKeys, savedList, unsaveQuestion } from "./saved";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z");

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(json));
});

describe("saqlanganlar", () => {
  it("saqlash, ro'yxat (kalitsiz), takroriy saqlash, olib tashlash", async () => {
    const u = await upsertUser(db, { id: 1 });
    await saveQuestion(db, u.id, "v07", "1", T0);
    await saveQuestion(db, u.id, "v07", "36", new Date(T0.getTime() + 1000));
    await saveQuestion(db, u.id, "v07", "1", T0); // takror — xato emas
    expect((await savedKeys(db, u.id)).sort()).toEqual(["v07:1", "v07:36"]);

    const l = await savedList(db, u.id, T0);
    expect(l.items.map((i) => i.label)).toEqual(["36", "1"]); // yangisi tepada
    expect(l.items[1].topicLabel).toBeTruthy();
    const raw = JSON.stringify(l);
    for (const k of ["answerKey", "accepted", "key_note", "\"correct\""]) expect(raw).not.toContain(k);

    await unsaveQuestion(db, u.id, "v07", "36");
    expect(await savedKeys(db, u.id)).toEqual(["v07:1"]);
  });

  it("noto'g'ri savol va boshqa foydalanuvchi", async () => {
    const a = await upsertUser(db, { id: 1 });
    const b = await upsertUser(db, { id: 2 });
    await expect(saveQuestion(db, a.id, "v07", "999", T0)).rejects.toMatchObject({ status: 404 });
    await expect(saveQuestion(db, a.id, "v99", "1", T0)).rejects.toMatchObject({ status: 404 });
    await expect(saveQuestion(db, a.id, 5, "1", T0)).rejects.toMatchObject({ status: 400 });
    await saveQuestion(db, a.id, "v07", "1", T0);
    expect((await savedList(db, b.id, T0)).items).toEqual([]);
    await expect(savedCheck(db, b.id, "v07", "1", { "1": "A" }, T0)).rejects.toMatchObject({ status: 404 });
  });

  it("tekshiruv: to'g'ri/xato; bo'sh javob rad etiladi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await saveQuestion(db, u.id, "v07", "1", T0);
    const right = json.questions[0].correct as string;
    const wrong = ["A", "B", "C", "D"].find((x) => x !== right)!;
    expect((await savedCheck(db, u.id, "v07", "1", { "1": right }, T0)).allCorrect).toBe(true);
    const r = await savedCheck(db, u.id, "v07", "1", { "1": wrong }, T0);
    expect(r.allCorrect).toBe(false);
    expect(r.units[0].expected).toBe(right);
    await expect(savedCheck(db, u.id, "v07", "1", {}, T0)).rejects.toMatchObject({ status: 400 });
  });

  it("imtihon davomida shu variant savollari yashirin va tekshirilmaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await saveQuestion(db, u.id, "v07", "1", T0);
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    const during = new Date(T0.getTime() + 60_000);
    const l = await savedList(db, u.id, during);
    expect([l.items.length, l.hidden, l.total]).toEqual([0, 1, 1]);
    await expect(savedCheck(db, u.id, "v07", "1", { "1": "A" }, during)).rejects.toMatchObject({ status: 403 });
    await submitAttempt(db, u.id, attemptId, during);
    expect((await savedList(db, u.id, during)).items).toHaveLength(1);
  });
});
