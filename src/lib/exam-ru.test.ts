import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prepareExam } from "./exam-import";
import { localPayload } from "./question-lang";
import { isOpenAnswerCorrect } from "./normalize";

const json = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/v07.json"), "utf-8"));
const ru = JSON.parse(readFileSync(path.join(__dirname, "../../data/exams/ru/v07.json"), "utf-8"));

describe("ruscha savollar", () => {
  it("tuzilish asl variantdan: ball, rasm, harflar; berilmagan variantlar o'zbekcha qoladi", () => {
    const p = prepareExam(json, ru);
    const q4 = p.questions.find((q) => q.label === "4")!.payload as any;
    expect(q4.ru.items[0]).toEqual({ text: "Завершено строительство Панамского канала" });
    expect(q4.ru.options).toEqual(q4.options); // "2, 1, 3…" tarjima qilinmaydi
    expect(q4.ru.points).toBe(q4.points);
  });

  it("localPayload: ru tanlansa ruscha, aks holda o'zbekcha; ru maydoni klientga ko'rinmaydi", () => {
    const p = prepareExam(json, ru).questions[0].payload as any;
    expect(localPayload(p, "ru").stem).toMatch(/^Определите/);
    expect(localPayload(p, "uz").stem).toMatch(/^Oʻrta asrlarda/);
    expect(localPayload(p, "ru").ru).toBeUndefined();
    expect(localPayload(p, "ru").topic).toBe(p.topic);
    expect(localPayload({ stem: "x" }, "ru")).toEqual({ stem: "x" }); // tarjimasiz savol
  });

  it("ochiq javob: ruscha nomi farqli javob ham qabul qilinadi", () => {
    const key = prepareExam(json, ru).questions.find((q) => q.label === "37")!.answerKey as any;
    const a = key.parts.find((x: any) => x.label === "a").accepted;
    expect(isOpenAnswerCorrect("Палата пэров", a)).toBe(true);
    expect(isOpenAnswerCorrect("Perlar", a)).toBe(true);
    const b = key.parts.find((x: any) => x.label === "b").accepted;
    expect(isOpenAnswerCorrect("Пруссия", b)).toBe(true); // kirill → lotin normalizatsiyasi
  });

  it("tuzilishi mos kelmagan tarjima rad etiladi", () => {
    expect(() => prepareExam(json, { variant_id: "v07", questions: { "4": { items: ["bitta"] } } })).toThrow(/items soni/);
    expect(() => prepareExam(json, { variant_id: "v07", questions: { "99": { stem: "x" } } })).toThrow(/yo'q/);
    expect(() => prepareExam(json, { variant_id: "v08", questions: {} })).toThrow(/variant_id/);
  });
});
