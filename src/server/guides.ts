import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { GUIDES, type Guides } from "@/lib/guides";
import { ApiError } from "./attempts";

export const GUIDES_DIR = path.join(process.cwd(), "assets", "guides");

export type GuideDto = { id: string; title: string; description: string | null; available: boolean; sizeKb: number | null };
export type GuideSectionDto = { id: string; title: string; items: GuideDto[] };

async function sizeKb(file: string | null) {
  if (!file) return null;
  try { return Math.max(1, Math.round((await stat(path.join(GUIDES_DIR, file))).size / 1024)); } catch { return null; }
}

/** Bo'limlar va qo'llanmalar; fayli yo'q (yoki hali qo'yilmagan) band — "Tez orada". */
export async function listGuides(g: Guides = GUIDES): Promise<GuideSectionDto[]> {
  return Promise.all(g.sections.map(async (s) => ({
    id: s.id, title: s.title,
    items: await Promise.all(s.items.map(async (it) => {
      const kb = await sizeKb(it.file);
      return { id: it.id, title: it.title, description: it.description ?? null, available: kb !== null, sizeKb: kb };
    })),
  })));
}

/** PDF baytlari (faqat ro'yxatdagi fayl — yo'l manifestdan, foydalanuvchidan emas). */
export async function guideFile(id: string, g: Guides = GUIDES) {
  const it = g.sections.flatMap((s) => s.items).find((x) => x.id === id);
  if (!it) throw new ApiError(404, "Qo'llanma topilmadi");
  if (!it.file) throw new ApiError(404, "Bu qo'llanma hali tayyor emas");
  try {
    const bytes = await readFile(path.join(GUIDES_DIR, it.file));
    return { bytes, fileName: it.file, title: it.title };
  } catch {
    throw new ApiError(404, "Bu qo'llanma hali tayyor emas");
  }
}
