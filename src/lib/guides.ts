import { z } from "zod";
import raw from "../../data/guides.json";

/**
 * Qo'llanmalar (PDF) ro'yxati: data/guides.json. Fayllar assets/guides/ da (public emas — faqat API orqali).
 * file: null — "Tez orada" (fayl hali tayyor emas).
 */
const Id = z.string().regex(/^[a-z0-9-]{2,40}$/);
export const GuideItemSchema = z.object({
  id: Id,
  title: z.string().min(2).max(120),
  description: z.string().max(240).optional(),
  file: z.string().regex(/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,80}\.pdf$/).nullable(),
});
export const GuidesSchema = z.object({
  sections: z.array(z.object({ id: Id, title: z.string().min(2).max(120), items: z.array(GuideItemSchema) })),
});
export type Guides = z.infer<typeof GuidesSchema>;

export const GUIDES: Guides = GuidesSchema.parse(raw);
