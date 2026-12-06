/**
 * Savol matni o'quvchi tilida: payload.ru (ruscha tarjima, kalitsiz) bo'lsa — uning matnlari,
 * aks holda o'zbekcha. Tuzilish (ball, mavzu, rasm) asl payload'dan.
 */
export function localPayload<P = any>(payload: P, lang: string): P {
  const p = payload as any;
  if (!p || typeof p !== "object") return payload;
  const { ru, ...base } = p;
  return (lang === "ru" && ru ? { ...base, ...ru } : base) as P;
}
