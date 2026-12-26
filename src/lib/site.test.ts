import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { siteText, TRY_EVENTS, VARIANTS } from "./site";

const root = path.join(__dirname, "../..");
describe("ochiq sayt", () => {
  it("variantlar soni bo'rttirilmagan", () => {
    const dir = path.join(root, "data/exams");
    const open = readdirSync(dir).filter((f) => f.endsWith(".json") && !JSON.parse(readFileSync(path.join(dir, f), "utf8")).hidden);
    expect(VARIANTS).toBeLessThanOrEqual(open.length);
  });
  it("uz va ru bir xil tuzilishda, ekran rasmlari bor", () => {
    const shape = (x: unknown): unknown => (Array.isArray(x) ? x.map(shape) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
    expect(shape(siteText("ru"))).toEqual(shape(siteText("uz")));
    for (const i of siteText("uz").exam.items) expect(existsSync(path.join(root, "public/site", `${i.img}.jpg`))).toBe(true);
  });
  it("namunaviy savol: to'g'ri javob — eng oldingi voqea", () => {
    expect([...TRY_EVENTS].sort((a, b) => a.year - b.year)[0].id).toBe("parvon");
    for (const l of ["uz", "ru"] as const) expect(siteText(l).tryIt.right).toContain("1221");
  });
});
