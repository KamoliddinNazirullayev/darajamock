import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { GUIDES, GuidesSchema } from "@/lib/guides";
import { GUIDES_DIR, guideFile, listGuides } from "./guides";

describe("qo'llanmalar", () => {
  it("data/guides.json: id'lar takrorlanmaydi, ko'rsatilgan fayllar mavjud", () => {
    const ids = GUIDES.sections.flatMap((s) => [s.id, ...s.items.map((i) => i.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const it of GUIDES.sections.flatMap((s) => s.items)) {
      if (it.file) expect(existsSync(path.join(GUIDES_DIR, it.file)), it.file).toBe(true);
    }
  });

  it("fayl nomi xavfsiz bo'lishi shart (yo'l bilan chiqib bo'lmaydi)", () => {
    const bad = (file: string) => GuidesSchema.safeParse({ sections: [{ id: "x1", title: "Bo'lim", items: [{ id: "y1", title: "Qo'llanma", file }] }] }).success;
    expect(bad("../secret.pdf")).toBe(false);
    expect(bad("a/b.pdf")).toBe(false);
    expect(bad("notes.txt")).toBe(false);
    expect(bad("6-yilnomalar.pdf")).toBe(true);
  });

  it("fayli yo'q band — 'Tez orada', yuklab bo'lmaydi; mavjud fayl o'qiladi", async () => {
    const g = GuidesSchema.parse({ sections: [{ id: "s1", title: "Bo'lim", items: [
      { id: "tayyor", title: "Tayyor", file: "README-test.pdf" },
      { id: "kutilmoqda", title: "Kutilmoqda", file: null },
      { id: "yoq", title: "Yo'qolgan", file: "yoq-fayl.pdf" },
    ] }] });
    const { writeFile, rm } = await import("node:fs/promises");
    const f = path.join(GUIDES_DIR, "README-test.pdf");
    await writeFile(f, "%PDF-1.4 test");
    try {
      const [s] = await listGuides(g);
      expect(s.items.map((i) => [i.id, i.available])).toEqual([["tayyor", true], ["kutilmoqda", false], ["yoq", false]]);
      expect((await guideFile("tayyor", g)).bytes.toString()).toContain("%PDF");
      await expect(guideFile("kutilmoqda", g)).rejects.toMatchObject({ status: 404 });
      await expect(guideFile("yoq", g)).rejects.toMatchObject({ status: 404 });
      await expect(guideFile("boshqa", g)).rejects.toMatchObject({ status: 404 });
    } finally {
      await rm(f, { force: true });
    }
  });
});
