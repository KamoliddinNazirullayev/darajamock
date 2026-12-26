import { describe, expect, it } from "vitest";
import { COMPANY, COMPANY_LABELS, offerDoc, priceText, privacyDoc } from "./legal";

describe("yuridik sahifalar", () => {
  it("ikki tilda bir xil tuzilish: bo'limlar, bandlar soni", () => {
    for (const doc of [privacyDoc, offerDoc]) {
      const shape = (l: "uz" | "ru") => doc(l).sections.map((s) => [s.h.split(".")[0], s.li?.length ?? 0, s.p?.length ?? 0]);
      expect(shape("ru")).toEqual(shape("uz"));
    }
  });
  it("oferta: narx, qaytarish muddati va usuli bor (O'RQ-792, 16-modda)", () => {
    for (const l of ["uz", "ru"] as const) {
      const text = JSON.stringify(offerDoc(l));
      expect(text).toContain(priceText(l));
      expect(text).toMatch(/10 (ish kuni|рабочих дней)/);
      expect(text).toMatch(/aksept|акцепт/);
    }
  });
  it("rekvizitlar: berilganlari to'g'ri formatda", () => {
    expect(Object.keys(COMPANY_LABELS)).toEqual(Object.keys(COMPANY));
    expect(JSON.stringify(COMPANY)).not.toMatch(/\b\d{14}\b/); // JShShIR ochiq sahifaga chiqmasin
    if (COMPANY.mfo) expect(COMPANY.mfo).toMatch(/^\d{5}$/);
    if (COMPANY.account) expect(COMPANY.account.replace(/\s/g, "")).toMatch(/^\d{20}$/);
  });
});
