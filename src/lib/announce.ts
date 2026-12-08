/** E'lonlar (ANONS): klient va server uchun umumiy turlar va cheklovlar. */
export const ANNOUNCE_TONES = ["blue", "purple", "green", "gold", "red"] as const;
export type AnnounceTone = (typeof ANNOUNCE_TONES)[number];

/** Ilova ichidagi bo'limlar: tugma havolasi `app:practice` ko'rinishida. */
export const APP_TARGETS = {
  practice: "Mashq",
  rating: "Reyting",
  guides: "Qo'llanmalar",
  cards: "Sana kartochkalari",
  blits: "Diagnostika",
  tilla: "Tillalarim",
  stats: "Statistika",
} as const;
export type AppTarget = keyof typeof APP_TARGETS;

export const ANNOUNCE_LIMITS = { title: 80, body: 300, button: 30, url: 300, image: 1_500_000 } as const;
/** Tavsiya etilgan banner o'lchami (eni:bo'yi = 12:5). */
export const BANNER_SIZE = { w: 1200, h: 500 } as const;

export type AnnouncementDto = {
  id: number;
  kind: "text" | "banner";
  tone: AnnounceTone;
  title: string;
  body: string | null;
  titleRu: string | null;
  bodyRu: string | null;
  buttonText: string | null;
  buttonTextRu: string | null;
  buttonUrl: string | null;
  /** /api/announcements/:id/image?v=… yoki null */
  imageUrl: string | null;
  /** faqat adminlar ko'radi */
  draft: boolean;
  /** faqat sinov guruhi (va adminlar) ko'radi */
  beta: boolean;
};

export type AdminAnnouncementDto = AnnouncementDto & {
  audience: "admin" | "beta" | "all";
  startsAt: string | null;
  endsAt: string | null;
  clicks: number;
  createdAt: string;
  /** qoralama | faol | rejalashtirilgan | muddati o'tgan */
  status: "draft" | "beta" | "live" | "scheduled" | "ended";
};

/** Joriy tilga mos matn (ruschasi bo'lmasa — o'zbekcha). */
export function localAnnouncement(a: AnnouncementDto, lang: string) {
  const ru = lang === "ru";
  return {
    title: (ru && a.titleRu) || a.title,
    body: (ru && a.bodyRu) || a.body,
    buttonText: (ru && a.buttonTextRu) || a.buttonText,
  };
}

/** Havola: https://… yoki app:bo'lim. Boshqasi — null. */
export function parseLink(url: string | null | undefined): { type: "url"; url: string } | { type: "app"; target: AppTarget } | null {
  if (!url) return null;
  if (url.startsWith("app:")) {
    const t = url.slice(4);
    return t in APP_TARGETS ? { type: "app", target: t as AppTarget } : null;
  }
  return /^https:\/\/[^\s]+$/i.test(url) ? { type: "url", url } : null;
}
