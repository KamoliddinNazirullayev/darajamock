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
import { resultPdf, reviewItems } from "./pdf";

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

  it("xatolar tahlili: savol matni va javoblar harf bilan birga matnda, kalitdagi yillarsiz", async () => {
    const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v16.json"), "utf-8"));
    const ru = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/ru/v16.json"), "utf-8"));
    const db = drizzle(new PGlite()) as unknown as Db;
    await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
    const prepared = prepareExam(json, ru);
    await importExam(db, { ...prepared, hidden: false });
    const u = await upsertUser(db, { id: 2 });
    const { attemptId } = await startAttempt(db, u.id, "v16");
    const q1 = json.questions[0];
    const wrongLetter = q1.correct === "A" ? "B" : "A";
    await saveAnswer(db, u.id, attemptId, "1", wrongLetter);
    await saveAnswer(db, u.id, attemptId, "33", "F");
    await saveAnswer(db, u.id, attemptId, "36a", "bilmayman");
    await submitAttempt(db, u.id, attemptId);
    const r = await getResult(db, u.id, attemptId);
    const items = reviewItems(r.questions, r.units, "uz");
    const first = items.find((i) => i.title === "1-topshiriq")!;
    expect(first.lines[0]).toBe(q1.stem);
    expect(first.given).toBe(`${wrongLetter}) ${q1.options[wrongLetter]}`);
    expect(first.expected).toBe(`${q1.correct}) ${q1.options[q1.correct]}`);
    const block = json.questions.find((q: { type: string }) => q.type === "block_matching");
    const b33 = items.find((i) => i.title === "33-topshiriq")!;
    expect(b33.given).toBe(`F) ${block.shared_options.F.text}`);
    expect(block.shared_options.B.text).not.toContain(String(block.shared_options.B.year));
    expect(b33.lines.join(" ")).not.toContain(String(block.shared_options.B.year)); // kalitdagi yil chiqmaydi
    const open = items.find((i) => i.title.startsWith("36-topshiriq"))!;
    expect(open.given).toBe("bilmayman");
    expect(items.find((i) => i.title === "15-topshiriq")!.image).toBe("/exam-img/v16_q15_map.png");
    // javobsiz birliklar ham bor; ruscha matn payload.ru dan
    expect(items.length).toBe(r.units.filter((x) => !x.correct).length);
    const ruFirst = reviewItems(r.questions, r.units, "ru").find((i) => i.title === "Задание 1")!;
    expect(ruFirst.lines[0]).toBe(ru.questions["1"].stem);
    const { bytes } = await resultPdf(r, { name: "Test" });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(5); // 50+ band savol matni bilan
    if (process.env.SAVE_PDF2) writeFileSync(process.env.SAVE_PDF2, bytes);
  });
});
