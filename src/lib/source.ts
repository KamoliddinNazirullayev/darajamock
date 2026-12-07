/** Trafik manbai havolalari: `src_NOM` (server: `src/server/sources.ts`). */
export const SOURCE_PREFIX = "src_";
const RE = /^src_([a-z0-9][a-z0-9_-]{0,31})$/i;

/** "src_Kanal" → "kanal"; boshqa narsa — null. */
export function parseSource(payload: string | null | undefined): string | null {
  const m = payload?.trim().match(RE);
  return m ? m[1].toLowerCase() : null;
}

/** Admin kiritgan nomdan manba nomi: kichik harf, faqat a-z 0-9 _ -, 32 belgigacha. */
export function cleanSourceName(raw: string): string | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "").slice(0, 32);
  return /^[a-z0-9]/.test(s) ? s : null;
}

