import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RU } from "./i18n-ru";
import { asLang, langFromCode, tr } from "./i18n";
import { TEXTS } from "@/bot/bot";
import { TOPICS } from "./topics";
import { REGIONS, GRADES } from "./profile";
import { FEEDBACK_TAGS } from "./feedback";
import { ACTIVE_MSG } from "@/server/guard";
import { NO_ACCESS_MESSAGE } from "@/server/auth";
import { MAX_SAVED } from "@/server/saved";
import { MAX_PARENTS } from "@/server/parents";

const ROOT = path.join(__dirname, "..");
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && !p.endsWith("i18n-ru.ts") ? [p] : [];
  });
}
const SRC = files(ROOT).map((p) => ({ p: path.relative(ROOT, p), s: readFileSync(p, "utf8") }));

/** "…" literal (qochirilgan belgilar bilan) → JS qiymati. */
const lit = (raw: string) => JSON.parse(raw) as string;
const STR = String.raw`"((?:[^"\\]|\\.)*)"`;
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Tarjima qilinadigan kalitlar: T("…"), L("…"), tr(x, "…"), EmptyState title/text/label, ApiError xabarlari. */
function keys() {
  const out = new Map<string, string>();
  const res = [
    new RegExp(String.raw`\b[TL]\(\s*${STR}`, "g"),
    new RegExp(String.raw`\btr\([^,()]+(?:\([^()]*\))?,\s*${STR}`, "g"),
    new RegExp(String.raw`new ApiError\(\d+,\s*${STR}`, "g"),
  ];
  for (const { p, s } of SRC) {
    for (const re of res) for (const m of s.matchAll(re)) out.set(lit(`"${m[1]}"`), p);
    if (p.startsWith("components")) {
      // EmptyState matnlari komponent ichida tarjima qilinadi
      for (const m of s.matchAll(new RegExp(String.raw`<EmptyState[\s\S]*?/>`, "g"))) {
        for (const a of m[0].matchAll(new RegExp(String.raw`(?:title|text|label)[=:]\s*\{?${STR}`, "g"))) out.set(lit(`"${a[1]}"`), p);
        for (const a of m[0].matchAll(new RegExp(String.raw`\?\s*${STR}\s*:\s*${STR}`, "g"))) { out.set(lit(`"${a[1]}"`), p); out.set(lit(`"${a[2]}"`), p); }
      }
    }
  }
  return out;
}

describe("i18n", () => {
  it("tr: rus tili, zaxira, o'zgaruvchilar, naqshlar, kontekst", () => {
    expect(tr("ru", "Orqaga")).toBe("Назад");
    expect(tr("ru", "Hech qachon tarjima qilinmagan matn")).toBe("Hech qachon tarjima qilinmagan matn");
    expect(tr("uz", "{n} ball", { n: 5 })).toBe("5 ball");
    expect(tr("ru", "{n} ball", { n: 5 })).toBe("5 б.");
    expect(tr("ru", "3-variant")).toBe("Вариант 3");
    expect(tr("uz", "Izoh|explain")).toBe("Izoh");
    expect(tr("ru", "Izoh|explain")).not.toBe(tr("ru", "Izoh"));
    expect(langFromCode("ru-RU")).toBe("ru");
    expect(langFromCode("uz")).toBe("uz");
    expect(langFromCode(undefined)).toBe("uz");
    expect(asLang("xx")).toBe("uz");
  });

  it("koddagi har bir tarjima kaliti RU lug'atida bor", () => {
    const missing = [...keys()].filter(([k]) => tr("ru", k) === k.replace(/\|[a-z]+$/, "") && !/^[\s\d·—–…%/+:.,()-]*$/.test(k));
    expect(missing.map(([k, p]) => `${p}: ${k}`)).toEqual([]);
  });

  it("server tomonidan keladigan yorliqlar ham tarjima qilingan", () => {
    const labels = [
      ...Object.values(TOPICS), ...Object.values(REGIONS), ...Object.values(GRADES), ...Object.values(FEEDBACK_TAGS),
      ...Object.values(TEXTS), ACTIVE_MSG, NO_ACCESS_MESSAGE,
      `Ko'pi bilan ${MAX_SAVED} ta savol saqlash mumkin`, `Ko'pi bilan ${MAX_PARENTS} ta ota-ona ulash mumkin`,
    ];
    expect(labels.filter((l) => tr("ru", l) === l)).toEqual([]);
  });

  it("{o'zgaruvchilar} tarjimada mos", () => {
    const bad = Object.entries(RU).filter(([k, v]) => vars(k.replace(/\|[a-z]+$/, "")).join() !== vars(v).join());
    expect(bad).toEqual([]);
  });
});
