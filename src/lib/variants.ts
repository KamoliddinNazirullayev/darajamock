/**
 * O'quvchiga ko'rinadigan oddiy variant nomlari: "1-variant", "2-variant"...
 * Tartib — variant identifikatoridagi raqam bo'yicha (v07 < v08 < v15), yangi variant oxiriga qo'shiladi.
 * Ichki identifikator (v07) faqat admin/o'qituvchi joylarida ko'rinadi.
 */
import { T } from "./i18n";

const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

export function variantNameMap(ids: string[]) {
  const sorted = [...new Set(ids)].sort((a, b) => num(a) - num(b) || a.localeCompare(b));
  return new Map(sorted.map((id, i) => [id, `${i + 1}-variant`]));
}

// klient: bosh sahifa /api/exams ni yuklaganda to'ldiriladi
let names = new Map<string, string>();
export function setVariantNames(ids: string[]) { names = variantNameMap(ids); }
export const vname = (id: string | null | undefined) => (id ? T(names.get(id) ?? id.toUpperCase()) : "");
