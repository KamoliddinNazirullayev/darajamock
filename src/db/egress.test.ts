import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "./import";
import { questions } from "./schema";
import { loadExamRows, type Db } from "@/server/attempts";
import { questionIndex } from "@/server/qindex";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));

async function seeded() {
  const db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  const { examId } = await importExam(db as never, prepareExam(json));
  return { db, examId };
}

describe("trafikni tejash", () => {
  it("loadExamRows keshi: nusxa beradi va savol o'zgarsa yangilanadi", async () => {
    const { db, examId } = await seeded();
    const a = await loadExamRows(db, examId);
    expect(a).toHaveLength(43);
    (a[0].payload as any).stem = "buzildi"; // chaqiruvchi o'zgartirsa ham kesh buzilmaydi
    const b = await loadExamRows(db, examId);
    expect((b[0].payload as any).stem).not.toBe("buzildi");
    expect(b.map((r) => r.position)).toEqual(a.map((r) => r.position));

    await db.update(questions).set({ answerKey: { correct: "Z" } }).where(eq(questions.id, b[0].id));
    const c = await loadExamRows(db, examId);
    expect(c[0].answerKey).toEqual({ correct: "Z" });
  });

  it("questionIndex: faqat kichik ustunlar, mavzu bilan", async () => {
    const { db } = await seeded();
    const idx = await questionIndex(db);
    expect(idx).toHaveLength(43);
    expect(Object.keys(idx[0]).sort()).toEqual(["examId", "id", "label", "position", "topic", "type", "variantId"]);
    expect(idx.some((q) => typeof q.topic === "string")).toBe(true);
    // keshdan keyin ham o'zgarish ko'rinadi
    await db.update(questions).set({ payload: { ...(idx[0] as any), topic: "yangi_mavzu" } as any }).where(eq(questions.id, idx[0].id));
    expect((await questionIndex(db)).find((q) => q.id === idx[0].id)?.topic).toBe("yangi_mavzu");
  });
});
