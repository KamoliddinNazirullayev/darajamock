import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { changedExams, importExam } from "./import";
import { exams, questions } from "./schema";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const ru = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/ru/v07.json"), "utf-8"));

async function freshDb() {
  const db = drizzle(new PGlite());
  await migrate(db, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  return db;
}

describe("importExam (PGlite)", () => {
  it("v07 ni yozadi: 43 element, maks 101.00", async () => {
    const db = await freshDb();
    const res = await importExam(db, prepareExam(json));
    expect(res.questions).toBe(43);
    const [e] = await db.select().from(exams);
    expect(e.variantId).toBe("v07");
    expect(e.maxRaw).toBe("101.00");
  });

  it("qayta import idempotent (dublikat yo'q)", async () => {
    const db = await freshDb();
    await importExam(db, prepareExam(json));
    await importExam(db, prepareExam(json));
    expect(await db.select().from(exams)).toHaveLength(1);
    expect(await db.select().from(questions)).toHaveLength(43);
  });

  it("payload da kalit yo'q: to'g'ri javob, yillar, ochiq javoblar, izoh", async () => {
    const db = await freshDb();
    await importExam(db, prepareExam(json));
    const rows = await db.select().from(questions);
    for (const r of rows) {
      const s = JSON.stringify(r.payload);
      expect(s).not.toContain('"correct"');
      expect(s).not.toContain('"accepted"');
      expect(s).not.toContain('"year":');
      expect(s).not.toContain("key_note");
    }
    const q4 = (await db.select().from(questions).where(eq(questions.label, "4")))[0];
    expect((q4.answerKey as { correct: string }).correct).toBe("C");
    expect((q4.answerKey as { years: number[] }).years).toEqual([1914, 1891, 1881, 1912, 1910, 1882]);
    const q32 = (await db.select().from(questions).where(eq(questions.label, "32")))[0];
    expect(JSON.stringify(q32.payload)).not.toMatch(/XIII-VIII/);
  });

  it("ruscha tarjima: panelda tahrirlangan savolga ham qo'shiladi, o'zbekcha tahrir saqlanadi", async () => {
    const db = await freshDb();
    await importExam(db, prepareExam(json));
    const [q37] = await db.select().from(questions).where(eq(questions.label, "37"));
    const p = q37.payload as any;
    await db.update(questions).set({ payload: { ...p, stem: "Tahrirlangan matn" }, editedAt: new Date() }).where(eq(questions.id, q37.id));

    const res = await importExam(db, prepareExam(json, ru));
    expect(res.keptEdited).toBe(1);
    const [after] = await db.select().from(questions).where(eq(questions.id, q37.id));
    const ap = after.payload as any;
    expect(ap.stem).toBe("Tahrirlangan matn");
    expect(ap.ru.stem).toMatch(/Конституция/);
    expect(JSON.stringify(ap)).not.toContain('"accepted"');
    const acc = (after.answerKey as any).parts.find((x: any) => x.label === "a").accepted;
    expect(acc).toEqual(expect.arrayContaining(["Perlar", "Палата пэров"]));

    const [q1] = await db.select().from(questions).where(eq(questions.label, "1"));
    expect((q1.payload as any).ru.stem).toMatch(/^Определите/);
  });

  it("faqat o'zgargan variant qayta yoziladi: matn, kalit, ruscha, holat yoki bazadan o'chirilgan", async () => {
    const db = await freshDb();
    const p = prepareExam(json);
    expect(await changedExams(db, [p])).toEqual([p]); // yangi
    await importExam(db, p);
    expect(await changedExams(db, [prepareExam(json)])).toEqual([]);

    expect(await changedExams(db, [prepareExam(json, ru)])).toHaveLength(1);
    expect(await changedExams(db, [prepareExam({ ...json, hidden: true })])).toHaveLength(1);
    expect(await changedExams(db, [p], "draft")).toHaveLength(1);
    const key = structuredClone(json);
    key.questions.find((q: any) => q.no === 4).correct = "A";
    expect(await changedExams(db, [prepareExam(key)])).toHaveLength(1);

    await db.delete(questions);
    await db.delete(exams);
    expect(await changedExams(db, [p])).toHaveLength(1);
  });

  it("panelda tahrirlangan savol saqlanadi va variant o'zgargan deb hisoblanmaydi", async () => {
    const db = await freshDb();
    await importExam(db, prepareExam(json, ru));
    await db.update(questions).set({ answerKey: { correct: "D" }, editedAt: new Date() }).where(eq(questions.label, "4"));
    expect(await changedExams(db, [prepareExam(json, ru)])).toEqual([]);
    expect((await db.select().from(questions).where(eq(questions.label, "4")))[0].answerKey).toEqual({ correct: "D" });
  });
});
