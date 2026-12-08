/** Haftalik jonli mock: klient va server uchun umumiy turlar. */
export type MockPhase = "open" | "closed" | "live" | "ended";
export type AccessMode = "admin" | "beta" | "all";

export type MockCardDto = {
  id: number;
  title: string;
  startsAt: string;
  endsAt: string;
  regClosesAt: string;
  durationMin: number;
  price: number;
  contact: string;
  /** open: ro'yxat ochiq; closed: ro'yxat yopilgan, hali boshlanmagan; live: test ketmoqda; ended: tugagan */
  phase: MockPhase;
  registered: boolean;
  attempt: { id: number; status: "in_progress" | "submitted" | "expired" } | null;
  /** natija e'lon qilingan va o'quvchi qatnashgan bo'lsa */
  result: MockResultBrief | null;
  /** oldingi mockning e'lon qilingan natijasi (14 kun ichida) — yangi mock kartasida havola */
  lastResult: MockResultBrief | null;
  serverNow: string;
};

export type MockResultBrief = { mockId: number; title: string; startsAt: string; score: number; level: string | null; rank: number | null; participants: number };

/** "1234 5678" ko'rinishidagi kalitni tozalaydi: XXXX-XXXX (katta harf). */
export function normalizeMockKey(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4)}` : null;
}

export const fmtPrice = (n: number) => n.toLocaleString("ru-RU").replace(/ /g, " ");
