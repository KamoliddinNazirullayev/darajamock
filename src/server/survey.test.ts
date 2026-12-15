import { beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { upsertUser, type Db } from "./attempts";
import { surveyAnswer, surveyList, surveyResults, surveyState, surveySubmit, surveyXlsx } from "./survey";
import { SURVEYS } from "@/lib/survey";

let db: Db;
const S = SURVEYS[0];
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
});

const answerAll = async (userId: number, pick = (i: number) => i % 2) => {
  for (const q of S.questions) await surveyAnswer(db, userId, S.id, { q: q.id, o: q.options[pick(0) % q.options.length].id });
};

describe("so'rovnoma", () => {
  it("savollar to'g'ri tuzilgan: 11 ta, id noyob, har birida variant va ikki til", () => {
    expect(S.questions).toHaveLength(11);
    expect(new Set(S.questions.map((q) => q.id)).size).toBe(11);
    for (const q of S.questions) {
      expect(q.options.length).toBeGreaterThan(1);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
      for (const x of [q.text, ...q.options.map((o) => o.text)]) { expect(x.uz).toBeTruthy(); expect(x.ru).toBeTruthy(); }
    }
  });

  it("ochish yozuv yaratadi; javoblar saqlanadi; yakunlash hammasi javoblangandan keyin; keyin o'zgarmaydi", async () => {
    const u = await upsertUser(db, { id: 1 });
    const st = await surveyState(db, u.id, S.id);
    expect(st).toMatchObject({ finished: false, closed: false, answers: {} });
    expect((await surveyList(db))[0]).toMatchObject({ opened: 1, finished: 0 });

    await surveyAnswer(db, u.id, S.id, { q: "q1", o: "g11" });
    await expect(surveySubmit(db, u.id, S.id)).rejects.toMatchObject({ status: 400 });
    await expect(surveyAnswer(db, u.id, S.id, { q: "q1", o: "nope" })).rejects.toMatchObject({ status: 400 });
    await expect(surveyAnswer(db, u.id, S.id, { q: "q99", o: "g11" })).rejects.toMatchObject({ status: 400 });

    await answerAll(u.id);
    await surveyAnswer(db, u.id, S.id, { q: "q1", o: "other", other: "  Kollej talabasi  " });
    expect((await surveyState(db, u.id, S.id)).answers.q1).toEqual({ o: "other", other: "Kollej talabasi" });
    // "Boshqa" bo'lmagan variantga matn yozilmaydi
    await surveyAnswer(db, u.id, S.id, { q: "q2", o: "instagram", other: "x" });
    expect((await surveyState(db, u.id, S.id)).answers.q2).toEqual({ o: "instagram" });

    expect(await surveySubmit(db, u.id, S.id)).toEqual({ finished: true });
    expect(await surveySubmit(db, u.id, S.id)).toEqual({ finished: true });
    expect((await surveyState(db, u.id, S.id)).finished).toBe(true);
    await expect(surveyAnswer(db, u.id, S.id, { q: "q1", o: "g9" })).rejects.toMatchObject({ status: 409 });
  });

  it("noma'lum so'rovnoma — 404", async () => {
    const u = await upsertUser(db, { id: 1 });
    await expect(surveyState(db, u.id, "yoq")).rejects.toMatchObject({ status: 404 });
  });

  it("admin natijalari: ochgan/tugatgan, holat va 1-savol kesimi, Boshqa matnlari; Excel", async () => {
    const a = await upsertUser(db, { id: 1, username: "ali" });
    const b = await upsertUser(db, { id: 2 });
    const c = await upsertUser(db, { id: 3 });
    await answerAll(a.id); await surveyAnswer(db, a.id, S.id, { q: "q1", o: "g11" }); await surveyAnswer(db, a.id, S.id, { q: "q4", o: "other", other: "Kitob yo'q" }); await surveySubmit(db, a.id, S.id);
    await answerAll(b.id); await surveyAnswer(db, b.id, S.id, { q: "q1", o: "g9" }); await surveySubmit(db, b.id, S.id);
    await surveyState(db, c.id, S.id); await surveyAnswer(db, c.id, S.id, { q: "q1", o: "g11" });

    const r = await surveyResults(db, S.id);
    expect(r.totals).toEqual({ opened: 3, finished: 2, unfinished: 1 });
    const q1 = r.questions.find((q) => q.id === "q1")!;
    expect(q1.answered).toBe(3);
    expect(q1.options.find((o) => o.id === "g11")!.count).toBe(2);
    expect(r.questions.find((q) => q.id === "q4")!.others).toEqual(["Kitob yo'q"]);

    const fin = await surveyResults(db, S.id, { status: "finished" });
    expect(fin.selected).toBe(2);
    expect(fin.questions.find((q) => q.id === "q1")!.options.find((o) => o.id === "g11")!.count).toBe(1);
    expect((await surveyResults(db, S.id, { q1: "g11" })).selected).toBe(2);
    expect((await surveyResults(db, S.id, { segment: "start" })).selected).toBe(3);

    const x = await surveyXlsx(db, S.id);
    expect(x).toMatchObject({ opened: 3, finished: 2 });
    expect(x.buffer.length).toBeGreaterThan(1000);
  });
});
