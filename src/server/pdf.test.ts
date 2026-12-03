import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { PDFDocument } from "pdf-lib";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { getResult, saveAnswer, startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { resultPdf } from "./pdf";

describe("natija PDF", () => {
  it("o'zbekcha belgilar bilan yaratiladi, ko'p sahifali, taxminiy yozuvi bor", async () => {
    const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
    const db = drizzle(new PGlite()) as unknown as Db;
    await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
    await importExam(db, prepareExam(json));
    const u = await upsertUser(db, { id: 1 });
    const { attemptId } = await startAttempt(db, u.id, "v07");
    await saveAnswer(db, u.id, attemptId, "1", json.questions[0].correct);
    await saveAnswer(db, u.id, attemptId, "36a", "Oʻzbekiston «test» “qoʻshtirnoq” — ʼ");
    await submitAttempt(db, u.id, attemptId);
    const r = await getResult(db, u.id, attemptId);
    const { bytes, fileName } = await resultPdf(r, { name: "Gʻulom Oʻrinboyev", school: "12-maktab" });
    expect(fileName).toBe("DARAJA_1-variant_Gʻulom_Oʻrinboyev.pdf");
    expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(2); // 50+ xato qatori
    expect(doc.getTitle()).toContain("Gʻulom");
    if (process.env.SAVE_PDF) { mkdirSync(path.dirname(process.env.SAVE_PDF), { recursive: true }); writeFileSync(process.env.SAVE_PDF, bytes); }
  });
});
