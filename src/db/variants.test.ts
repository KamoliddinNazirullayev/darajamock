import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { prepareExam } from "@/lib/exam-import";
import { flattenUnits, examFileSchema } from "@/lib/exam-schema";
import { TOPIC_IDS } from "@/lib/topics";
import { isOpenAnswerCorrect } from "@/lib/normalize";

const dir = path.join(__dirname, "../../data/exams");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

describe("barcha variantlar (data/exams)", () => {
  it("kamida 7 ta variant bor", () => {
    expect(files.length).toBeGreaterThanOrEqual(7);
  });

  for (const f of files) {
    describe(f, () => {
      const json = JSON.parse(readFileSync(path.join(dir, f), "utf-8"));
      const ruPath = path.join(dir, "ru", f);
      const ru = JSON.parse(readFileSync(ruPath, "utf-8"));

      it("sxemaga mos: 1–45 topshiriq, 55 birlik, fayl nomi = variant_id", () => {
        const exam = examFileSchema.parse(json);
        expect(f).toBe(`${exam.variant_id}.json`);
        expect(flattenUnits(exam)).toHaveLength(55);
        // 33–35 odatda bitta blok (43 yozuv); ba'zi mualliflik variantlarida 3 ta oddiy yopiq savol (45 yozuv)
        const hasBlock = exam.questions.some((q) => q.type === "block_matching");
        expect(exam.questions).toHaveLength(hasBlock ? 43 : 45);
      });

      it("hammasi verified=false, har birida mavzu bor (4-qoida)", () => {
        for (const q of json.questions) {
          expect(q.verified).toBe(false);
          expect(TOPIC_IDS).toContain(q.topic);
        }
      });

      it("talabaga ko'rinadigan payload'da kalit yo'q (1-qoida)", () => {
        const prepared = prepareExam(json);
        const blob = JSON.stringify(prepared.questions.map((q) => q.payload));
        for (const k of ['"correct"', '"accepted"', '"key_note"', '"note"']) expect(blob).not.toContain(k);
        expect(blob).not.toMatch(/"year":/); // xronologiya/blok yillari kalit; kind:"year" bunga kirmaydi
      });

      it("ruscha tarjima: har bir savolda bor, kalit chiqmaydi, ochiq javoblar ikkala tilda", () => {
        const prepared = prepareExam(json, ru);
        for (const q of prepared.questions) {
          const p = q.payload as any;
          expect(p.ru, `${f} #${q.label}`).toBeTruthy();
          expect(p.ru.stem).toMatch(/[а-яё]/i);
          expect(p.ru.topic).toBeUndefined();
        }
        const blob = JSON.stringify(prepared.questions.map((q) => q.payload));
        for (const k of ['"correct"', '"accepted"', '"key_note"', '"note"']) expect(blob).not.toContain(k);
        expect(blob).not.toMatch(/"year":/);
        // ruscha qabul qilinadigan javoblar kalitga qo'shilgan, o'zbekchasi saqlangan
        for (const q of json.questions.filter((x: any) => x.type === "open")) {
          const key = prepared.questions.find((x) => x.label === String(q.no))!.answerKey as any;
          for (const part of q.parts) {
            const acc = key.parts.find((x: any) => x.label === part.label).accepted as string[];
            expect(acc).toEqual(expect.arrayContaining(part.accepted));
            for (const a of ru.questions[String(q.no)]?.parts?.[part.label]?.accepted ?? []) expect(isOpenAnswerCorrect(a, acc, part.kind)).toBe(true);
          }
        }
      });

      it("rasmlar mavjud", () => {
        for (const q of json.questions) {
          if (q.image) expect(existsSync(path.join(__dirname, "../../public", q.image))).toBe(true);
        }
      });

      it("ochiq javoblar bo'sh emas, yil/son javoblarda raqam bor", () => {
        for (const q of json.questions.filter((x: any) => x.type === "open")) {
          for (const p of q.parts) {
            expect(p.accepted.length).toBeGreaterThan(0);
            if (p.kind !== "text") for (const a of p.accepted) expect(a).toMatch(/\d/);
          }
        }
      });
    });
  }
});
